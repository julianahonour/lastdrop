import {existsSync,readFileSync,mkdirSync,openSync,writeFileSync,fsyncSync,closeSync} from 'node:fs'
import {join} from 'node:path'
import {formatEther,keccak256,parseAbi,parseEther} from 'viem'

const feeAbi=parseAbi(['function getL1Fee(bytes) view returns(uint256)'])
const oracle='0x420000000000000000000000000000000000000F'
const gasPriceCap=20000001n
const startNonces={register:{operator:1},deploy:{operator:2},journeys:{operator:3,holder:0,recipient:0}}
export const caps={
  register:{operator:parseEther('0.0013360000018')},
  deploy:{operator:parseEther('0.0000660000033')},
  journeys:{operator:parseEther('0.00008'),holder:parseEther('0.00012'),recipient:parseEther('0.00007')},
}
const eq=(a,b)=>a?.toLowerCase()===b?.toLowerCase()

export function releaseEngine({clients,accounts,directory,batch,mintSpend,report=console.log}) {
  mkdirSync(directory,{recursive:true,mode:0o700})
  const [primary,...others]=clients
  const totals={}
  const nextNonce={...startNonces[batch]}
  const processed=new Set()
  const roleCaps=caps[batch]
  async function verify(record) {
    const expected=record.request
    const receipt=await primary.waitForTransactionReceipt({hash:record.hash,timeout:90000,confirmations:1})
    for(const client of clients) {
      const [chainId,tx,current,raw]=await Promise.all([
        client.getChainId(),client.getTransaction({hash:record.hash}),client.getTransactionReceipt({hash:record.hash}),
        client.request({method:'eth_getTransactionReceipt',params:[record.hash]}),
      ])
      const signedChain=tx.chainId??(tx.v>=35n?Number((tx.v-35n)/2n):0)
      if(chainId!==196 || signedChain!==196 || current.status!=='success' || current.blockHash!==receipt.blockHash ||
         tx.nonce!==expected.nonce || !eq(tx.from,expected.from) || !eq(tx.to??undefined,expected.to??undefined) ||
         tx.input!==expected.data || tx.value!==BigInt(expected.value) || tx.gas!==BigInt(expected.gas) ||
         tx.gasPrice!==BigInt(expected.gasPrice)) throw Error('Unexpected transaction or RPC disagreement for '+record.hash)
      const total=tx.value+current.gasUsed*current.effectiveGasPrice+BigInt(raw.l1Fee??0)+BigInt(raw.operatorFee??0)
      if(total>BigInt(record.maximum)) throw Error('Receipt cost exceeded signed maximum for '+record.hash)
      if(client===primary) record.spent=total
      else if(total!==record.spent) throw Error('RPC expenditure disagreement for '+record.hash)
    }
    return receipt
  }
  function charge(role,amount) {
    const total=(totals[role]??0n)+amount
    const spent=Object.values(totals).reduce((a,b)=>a+b,0n)+amount+mintSpend
    if(total>roleCaps[role] || spent>parseEther('0.00250')) throw Error('Batch or release budget limit reached.')
    return total
  }
  async function step(key,role,{to,data,value=0n},gasCeiling) {
    if(processed.has(key) || !/^[a-z0-9-]+$/.test(key) || !roleCaps[role]) throw Error('Invalid or duplicate step.')
    processed.add(key)
    const signer=accounts[role]
    const path=join(directory,key+'.json')
    if(existsSync(path)) {
      const record=JSON.parse(readFileSync(path,'utf8'))
      if(record.role!==role || record.request.nonce!==nextNonce[role] || !eq(record.request.from,signer.address) || !eq(record.request.to??undefined,to??undefined) ||
         record.request.data!==data || BigInt(record.request.value)!==value) throw Error('Existing journal step differs from this session.')
      const receipt=await verify(record)
      totals[role]=charge(role,record.spent)
      nextNonce[role]++
      report(key+' already confirmed '+record.hash)
      return receipt
    }
    const req={account:signer.address,to,data,value}
    const readings=await Promise.all(clients.map(async client=>{
      const [chain,latest,pending,price,estimate,balance]=await Promise.all([
        client.getChainId(),client.getTransactionCount({address:signer.address,blockTag:'latest'}),
        client.getTransactionCount({address:signer.address,blockTag:'pending'}),client.getGasPrice(),
        client.estimateGas(req),client.getBalance({address:signer.address}),client.call(req),
      ])
      if(chain!==196 || latest!==pending || price>gasPriceCap || (gasCeiling && estimate>gasCeiling)) {
        throw Error(`${key}: chain ${chain}, latest nonce ${latest}, pending nonce ${pending}, gas price ${price}, estimated gas ${estimate}.`)
      }
      return {nonce:latest,price,estimate,balance}
    }))
    const nonce=readings[0].nonce
    if(nonce!==nextNonce[role] || readings.some(x=>x.nonce!==nonce)) throw Error('Unexpected actor nonce.')
    const estimated=readings.reduce((a,b)=>a>b.estimate?a:b.estimate,0n)
    const gas=gasCeiling??((estimated*115n+99n)/100n)
    const gasPrice=readings.reduce((a,b)=>a>b.price?a:b.price,0n)
    const maximum=value+gas*gasPrice
    charge(role,maximum)
    if(readings.some(x=>x.balance<maximum)) throw Error('Signer cannot cover the maximum for '+key)
    const serialized=await signer.signTransaction({chainId:196,type:'legacy',to,data,value,nonce,gas,gasPrice})
    for(const client of clients) {
      if(await client.readContract({address:oracle,abi:feeAbi,functionName:'getL1Fee',args:[serialized]})!==0n) throw Error('Unexpected extra L1 fee.')
    }
    const hash=keccak256(serialized)
    const journal={hash,role,maximum:String(maximum),request:{from:signer.address,to,data,value:String(value),nonce,gas:String(gas),gasPrice:String(gasPrice)}}
    const fd=openSync(path,'wx',0o600)
    try { writeFileSync(fd,JSON.stringify(journal)+'\n'); fsyncSync(fd) }
    finally {closeSync(fd)}
    report(key+' expected hash '+hash+'; maximum '+formatEther(maximum)+' OKB')
    try {
      if(await primary.sendRawTransaction({serializedTransaction:serialized})!==hash) throw Error()
    } catch { throw Error('Submission uncertain. Verify the journaled hash before retrying: '+hash) }
    const receipt=await verify(journal)
    totals[role]=charge(role,journal.spent)
    nextNonce[role]++
    report(key+' confirmed at '+receipt.blockNumber+'; paid '+formatEther(journal.spent)+' OKB')
    return receipt
  }
  return {primary,others,step,totals}
}
