import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createPublicClient,http,parseAbi,decodeEventLog,encodeDeployData,formatUnits,getContractAddress,keccak256,zeroAddress} from 'viem'
import {processor,transistors,nativeUsdc,circuitAbi,verifyCircuit} from './release-batches.mjs'
import {netlistHash} from './policy-netlist.mjs'

const urls=['https://rpc.xlayer.tech','https://xlayerrpc.okx.com']
const clients=urls.map(url=>createPublicClient({transport:http(url)}))
const operator='0x2dFA9a152F2C9441e96Ed5307733F717E3165426'
const addresses=[operator,'0x9F543006fe7F1E38af4117692768A21ff40C87d9','0x32d29D8aCFE73E66DB6Cb9F893900B5c45A56DA6']
const hash='0xac00fea640c0b61a21f9a734759896f99a395f5e3adf4595373e60cee7164691'
const block=77796449n
const blockHash='0x1f2eef59ffdc006c42c7398ab60b0858a69a9d0356d135af41be29c2a1228b75'
const circuitId=24n
const prior=JSON.parse(readFileSync('evidence/tapeout/mainnet-mint.json'))
const {abi,bytecode}=JSON.parse(readFileSync('out/LastDrop.sol/LastDrop.json'))
const data=encodeDeployData({abi,bytecode:bytecode.object,args:[processor,circuitId]})
const sim={account:operator,data,value:0n}
const tokenAbi=parseAbi(['function balanceOf(address) view returns(uint256)'])
const nandAbi=parseAbi(['function balanceOf(address,uint256) view returns(uint256)','event TransferSingle(address indexed operator,address indexed from,address indexed to,uint256 id,uint256 value)'])
const same=(a,b)=>a.toLowerCase()===b.toLowerCase()
const tips=await Promise.all(clients.map(client=>client.getBlockNumber()))
const snapshot=tips.reduce((a,b)=>a<b?a:b)
function findEvent(receipt,address,abi,eventName) {
  for(const log of receipt.logs.filter(log=>same(log.address,address))) {
    try { return decodeEventLog({abi,eventName,data:log.data,topics:log.topics}).args } catch {}
  }
  throw Error('Missing '+eventName)
}
const observations=await Promise.all(clients.map(async client=>{
  const [receipt,tx,raw,head,before,after,nonce,pending,gasPrice,gas,runtime,balances]=await Promise.all([
    client.getTransactionReceipt({hash}),client.getTransaction({hash}),client.request({method:'eth_getTransactionReceipt',params:[hash]}),
    client.getBlock({blockNumber:snapshot}),
    ...[block-1n,block].map(blockNumber=>client.readContract({address:transistors,abi:nandAbi,functionName:'balanceOf',args:[operator,0n],blockNumber})),
    client.getTransactionCount({address:operator}),
    client.getTransactionCount({address:operator,blockTag:'pending'}),
    client.getGasPrice(),client.estimateGas(sim),client.call({...sim,blockNumber:snapshot}),
    Promise.all(addresses.map(async address=>({address,
      okb:formatUnits(await client.getBalance({address,blockNumber:snapshot}),18),
      usdc:formatUnits(await client.readContract({address:nativeUsdc,abi:tokenAbi,functionName:'balanceOf',args:[address],blockNumber:snapshot}),6)}))),
    verifyCircuit(client,circuitId,block),verifyCircuit(client,circuitId,snapshot),
  ])
  assert.equal(receipt.status,'success')
  assert.equal(receipt.blockNumber,block)
  assert.equal(receipt.blockHash,blockHash)
  assert(same(tx.from,operator)&&same(tx.to,processor))
  assert.equal(tx.nonce,1)
  assert.equal(tx.value,1300000000000000n)
  assert.equal(tx.input,prior.nextRegistration.data)
  assert.equal(nonce,2)
  assert.equal(pending,2)
  assert.equal(before,495n)
  assert.equal(after,0n)
  const mint=findEvent(receipt,processor,circuitAbi,'Transfer')
  assert(mint.from===zeroAddress && same(mint.to,operator) && mint.tokenId===circuitId)
  const burn=findEvent(receipt,transistors,nandAbi,'TransferSingle')
  assert(same(burn.from,operator) && burn.to===zeroAddress && burn.id===0n && burn.value===495n)
  assert(gas<=3300000n && gasPrice<=20000001n)
  assert(runtime.data && runtime.data!=='0x')
  const l1=BigInt(raw.l1Fee ?? 0)
  const operatorFee=BigInt(raw.operatorFeeConstant ?? 0)+receipt.gasUsed*BigInt(raw.operatorFeeScalar ?? 0)/1000000n
  return {snapshotHash:head.hash,gas,gasPrice,runtimeHash:keccak256(runtime.data),balances,
    gasUsed:receipt.gasUsed,effectiveGasPrice:receipt.effectiveGasPrice,l1,operatorFee,nonce,
    cost:tx.value+receipt.gasUsed*receipt.effectiveGasPrice+l1+operatorFee}
}))
const [result,other]=observations
for(const key of ['snapshotHash','runtimeHash','balances','cost','gasUsed','effectiveGasPrice']) assert.deepEqual(result[key],other[key],key)
const ledger=getContractAddress({from:operator,nonce:2n})
const adapter=getContractAddress({from:ledger,nonce:1n})
const cumulative=result.cost+661672220083611n
const remaining=2500000000000000n-cumulative
const maxDeploy=66000003300000n
assert(remaining>=maxDeploy+270000000000000n)
console.log(JSON.stringify({chainId:196,rpcs:urls,hash,block,blockHash,processor,circuitId,gateCount:495,netlistHash,
  status:'success',allow:{input:'0x030006000002060001',output:'0x01'},deny:{input:'0x070006000002060001',output:'0x00'},
  nandBefore:495,nandAfter:0,valueOkb:'0.0013',registrationOkb:formatUnits(result.cost,18),cumulativeOkb:formatUnits(cumulative,18),
  remainingOkb:formatUnits(remaining,18),snapshot,observations,
  deploy:{signer:operator,nonce:2,constructor:[processor,circuitId],nativeValue:0,calldataHash:keccak256(data),ledger,adapter,maxOkb:formatUnits(maxDeploy,18)}
},(_,value)=>typeof value==='bigint'?String(value):value,2))
