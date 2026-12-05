import {readFileSync} from 'node:fs'
import {createPublicClient,formatEther,formatUnits,http,parseAbi,parseAbiItem} from 'viem'

const plan=JSON.parse(readFileSync('evidence/tapeout/mainnet-unsigned-release.json'))
const token=plan.nativeUsdc
const primary=createPublicClient({transport:http(process.env.XLAYER_RPC || 'https://rpc.xlayer.tech',{timeout:12000,retryCount:1})})
const secondary=createPublicClient({transport:http('https://xlayerrpc.okx.com',{timeout:12000,retryCount:1})})
const paymentAbi=parseAbi(['function balanceOf(address) view returns(uint256)'])
const nandAbi=parseAbi(['function balanceOf(address,uint256) view returns(uint256)'])
const transfer=parseAbiItem('event Transfer(address indexed from,address indexed to,uint256 value)')
const chains=await Promise.all([primary.getChainId(),secondary.getChainId()])
if(chains.some(id=>id!==196)) throw Error('RPC network mismatch')
const tips=await Promise.all([primary.getBlockNumber(),secondary.getBlockNumber()])
const block=tips[0]<tips[1]?tips[0]:tips[1]
const baseline=77702111n
if(block<=baseline) throw Error('RPC tip is too old to recover release state')
const anchor=await primary.getBlock({blockNumber:block})
if((await secondary.getBlock({blockNumber:block})).hash!==anchor.hash) throw Error('X Layer endpoints disagree about the selected block')

async function firstCredit(read) {
  if (await read(baseline)!==0n || await read(block)===0n) return null
  let lo=baseline
  let hi=block
  while(hi-lo>1n) {
    const mid=(hi+lo)/2n
    if(await read(mid)===0n) lo=mid
    else hi=mid
  }
  return hi
}

const wallets=await Promise.all(Object.entries(plan.funding).map(async ([role,{address}])=>{
  const okb=(client,blockNumber)=>client.getBalance({address,blockNumber})
  const usdc=(client,blockNumber)=>client.readContract({address:token,abi:paymentAbi,functionName:'balanceOf',args:[address],blockNumber})
  const state=async client=>Promise.all([okb(client,block),usdc(client,block),client.getTransactionCount({address,blockNumber:block}),
    client.getTransactionCount({address,blockTag:'latest'}),client.getTransactionCount({address,blockTag:'pending'}),client.getCode({address,blockNumber:block})])
  const [a,b]=await Promise.all([state(primary),state(secondary)])
  if(a[0]!==b[0] || a[1]!==b[1] || a[2]!==b[2] || a[5]!==b[5] || (a[5] && a[5]!=='0x')) throw Error('Wallet cross-check failed for '+role)
  const noOutgoing=Number(a[2])===0 && [...a.slice(3,5),...b.slice(3,5)].every(n=>n===0)
  const funding=[]
  if(noOutgoing) {
    const [nativeBlock,tokenBlock]=await Promise.all([firstCredit(at=>okb(primary,at)), firstCredit(at=>usdc(primary,at))])
    if(nativeBlock!==null) {
      const funded=await primary.getBlock({blockNumber:nativeBlock,includeTransactions:true})
      const direct=funded.transactions.filter(tx=>tx.to?.toLowerCase()===address.toLowerCase() && tx.value>0n)
      const receipts=await Promise.all(direct.map(tx=>primary.getTransactionReceipt({hash:tx.hash})))
      funding.push({asset:'OKB',firstCreditBlock:String(nativeBlock),balanceIncrease:formatEther(await okb(primary,nativeBlock)),
        receipts:direct.flatMap((tx,i)=>receipts[i].status==='success'?[{hash:tx.hash,value:formatEther(tx.value),status:receipts[i].status}]:[])})
    }
    if(tokenBlock!==null) {
      const logs=await primary.getLogs({address:token,event:transfer,args:{to:address},fromBlock:tokenBlock,toBlock:tokenBlock,strict:true})
      const receipts=await Promise.all(logs.map(log=>primary.getTransactionReceipt({hash:log.transactionHash})))
      funding.push({asset:'USDC',firstCreditBlock:String(tokenBlock),balanceIncrease:formatUnits(await usdc(primary,tokenBlock),6),
        receipts:logs.flatMap((log,i)=>receipts[i].status==='success'?[{hash:log.transactionHash,value:formatUnits(log.args.value,6),status:receipts[i].status}]:[])})
    }
  }
  return {role,address,okb:formatEther(a[0]),usdc:formatUnits(a[1],6),nonce:a[2],latestNonces:[a[3],b[3]],pendingNonces:[a[4],b[4]],noOutgoing,funding}
}))
const transistor=plan.transactions[0].to
const deployer=wallets.find(wallet=>wallet.role==='operator').address
const nand=await primary.readContract({address:transistor,abi:nandAbi,functionName:'balanceOf',args:[deployer,0n],blockNumber:block})
console.log(JSON.stringify({chainId:196,block:String(block),blockHash:anchor.hash,
  endpoints:['https://rpc.xlayer.tech','https://xlayerrpc.okx.com'],wallets,deployerNand:String(nand)},null,2))
