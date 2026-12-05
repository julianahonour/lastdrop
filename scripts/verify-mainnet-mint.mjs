import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {createPublicClient, decodeEventLog, decodeFunctionResult, formatEther, formatUnits, http, isHash, parseAbi, parseEther} from 'viem'

const plan=JSON.parse(readFileSync('evidence/tapeout/mainnet-unsigned-release.json'))
const submission=JSON.parse(readFileSync('keystores/lastdrop-mint-submission.json'))
const {hash}=submission
if(submission.chainId!==196 || !isHash(hash)) throw Error('Invalid mint journal')
const endpoints=['https://rpc.xlayer.tech','https://xlayerrpc.okx.com']
const clients=endpoints.map(url=>createPublicClient({transport:http(url,{timeout:15000,retryCount:0})}))
const mint=plan.transactions[0]
const processor='0x7335a50819d44402e3D5E00239bBB80A13E7308F'
const [primary]=clients
const receiptAbi=parseAbi(['event TransferSingle(address indexed operator,address indexed from,address indexed to,uint256 id,uint256 value)',
  'function balanceOf(address,uint256) view returns(uint256)'])
const paymentAbi=parseAbi(['function balanceOf(address) view returns(uint256)'])
const checks=await Promise.all(clients.map(async client=>{
  const [chainId,tx,receipt,nand,rawReceipt]=await Promise.all([
    client.getChainId(),client.getTransaction({hash}),client.getTransactionReceipt({hash}),
    client.readContract({address:mint.to,abi:receiptAbi,functionName:'balanceOf',args:[mint.from,0n]}),
    client.request({method:'eth_getTransactionReceipt',params:[hash]}),
  ])
  const signedChain = tx.chainId ?? (tx.v >= 35n ? Number((tx.v-35n)/2n) : 0)
  if(chainId!==196 || signedChain!==196 || tx.nonce!==0 || tx.from.toLowerCase()!==mint.from.toLowerCase() ||
     tx.to?.toLowerCase()!==mint.to.toLowerCase() || tx.input!==mint.data || tx.value!==BigInt(mint.valueWei) ||
     receipt.status!=='success' || nand!==495n) throw Error('Receipt, exact approved mint, or NAND balance verification failed.')
  const matched=receipt.logs.filter(log=>log.address.toLowerCase()===mint.to.toLowerCase()).some(log=>{
    try {
      const {args}=decodeEventLog({abi:receiptAbi,eventName:'TransferSingle',data:log.data,topics:log.topics})
      return args.from==='0x0000000000000000000000000000000000000000' &&
        args.to.toLowerCase()===mint.from.toLowerCase() && args.id===0n && args.value===495n
    } catch {return false}
  })
  if(!matched) throw Error('Mint receipt lacks the expected 495-NAND credit event.')
  return {receipt,nand,spend:tx.value+receipt.gasUsed*receipt.effectiveGasPrice+BigInt(rawReceipt.l1Fee??0)}
}))
const [{receipt,spend,nand},other]=checks
if(receipt.blockHash!==other.receipt.blockHash || spend!==other.spend) throw Error('Official RPCs disagreed about mint confirmation or spend.')
const heads=await Promise.all(clients.map(client=>client.getBlockNumber({cacheTime:0})))
const snapshot=heads.reduce((oldest,head)=>head<oldest ? head : oldest)
const blocks=await Promise.all(clients.map(client=>client.getBlock({blockNumber:snapshot})))
if(blocks[0].hash!==blocks[1].hash || snapshot<receipt.blockNumber) throw Error('Could not anchor latest balances across both RPCs.')
const wallets=await Promise.all(Object.entries(plan.funding).map(async ([role,{address}])=>{
  const snapshots=await Promise.all(clients.map(client=>Promise.all([
    client.getBalance({address,blockNumber:snapshot}),
    client.readContract({address:plan.nativeUsdc,abi:paymentAbi,functionName:'balanceOf',args:[address],blockNumber:snapshot}),
  ])))
  const [[okb,usdc],another]=snapshots
  if(okb!==another[0] || usdc!==another[1]) throw Error('Cross-RPC wallet balance disagreement for '+role)
  return {role,address,okb:formatEther(okb),usdc:formatUnits(usdc,6)}
}))
const quote = JSON.parse(execFileSync(process.execPath,['scripts/deployment-quote.mjs'],{
  env:{...process.env,XLAYER_RPC:endpoints[0],LASTDROP_PROCESSOR:processor},encoding:'utf8',
}))
const registration=quote.calls[1]
if(registration.to!==processor || BigInt(registration.valueWei)!==1300000000000000n) throw Error('Registration fee or processor changed.')
const call={account:mint.from,to:registration.to,value:BigInt(registration.valueWei),data:registration.data}
const registrationQuotes=await Promise.all(clients.map(async client=>{
  const [estimate,price,simulation]=await Promise.all([client.estimateGas(call),client.getGasPrice(),client.call(call)])
  const predictedId=decodeFunctionResult({abi:parseAbi(['function tapeout(bytes,uint32,uint32) returns(uint256)']),functionName:'tapeout',data:simulation.data})
  return {gas:String(estimate),gasPriceWei:String(price),estimatedTotalOkb:formatEther(call.value+estimate*price),predictedId:String(predictedId)}
}))
const remaining= parseEther('0.00250')-spend
console.log(JSON.stringify({chainId:196,endpoints,block:String(receipt.blockNumber),blockHash:receipt.blockHash,hash,
  successful:true,nand:String(nand),gasUsed:String(receipt.gasUsed),effectiveGasPriceWei:String(receipt.effectiveGasPrice),
  actualExpenditureOkb:formatEther(spend),remainingEnvelopeOkb:formatEther(remaining),balanceBlock:String(snapshot),wallets,
  nextRegistration:{...registration,netlistHash:quote.netlistHash,quotes:registrationQuotes,status:'Unsigned. Separate owner approval required.'}},null,2))
