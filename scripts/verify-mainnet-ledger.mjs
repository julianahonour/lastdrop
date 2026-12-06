import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createPublicClient,encodeDeployData,formatEther,formatUnits,getContractAddress,http,keccak256,parseAbi} from 'viem'
import {processor,nativeUsdc,verifyCircuit,verifyLedger} from './release-batches.mjs'
import {caps} from './release-batch-engine.mjs'

const registration=JSON.parse(readFileSync('evidence/tapeout/mainnet-registration.json'))
const rpcs=registration.rpcs
const clients=rpcs.map(url=>createPublicClient({transport:http(url)}))
const {ledger,adapter,signer}=registration.deploy
const addresses=registration.observations[0].balances.map(wallet=>wallet.address)
const hash='0x7bceeff211fd5a0bc174756d0bbde0b2a8beed397bbe0b13af8b1e44208b5bac'
const deploymentBlock=77797355n
const circuitId=24n
const blockHash='0xa1f2879006bb128af2fd6bf5dab78d98475c9451a7096b53d97feafc329c65ed'
const artifact=path=>JSON.parse(readFileSync('out/'+path+'.sol/'+path+'.json'))
const creation=path=>{
  const {abi,bytecode}=artifact(path)
  return encodeDeployData({abi,bytecode:bytecode.object,args:[processor,circuitId]})
}
const data=creation('LastDrop')
assert.equal(keccak256(data),registration.deploy.calldataHash)
assert.equal(getContractAddress({from:signer,nonce:2n}),ledger)
assert.equal(getContractAddress({from:ledger,nonce:1n}),adapter)
const tokenAbi=parseAbi(['function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)'])
const tips=await Promise.all(clients.map(client=>client.getBlockNumber()))
const snapshot=tips.reduce((a,b)=>a<b?a:b)
const observations=await Promise.all(clients.map(async client=>{
  const [receipt,transaction,raw,head,ledgerCode,adapterCode,expectedAdapter,wallets,allowance,gasPrice,configuredAdapter]=await Promise.all([
    client.getTransactionReceipt({hash}),client.getTransaction({hash}),client.request({method:'eth_getTransactionReceipt',params:[hash]}),
    client.getBlock({blockNumber:snapshot}),client.getCode({address:ledger,blockNumber:deploymentBlock}),client.getCode({address:adapter,blockNumber:deploymentBlock}),
    client.call({account:signer,data:creation('TapeOutPolicy'),blockNumber:deploymentBlock}),
    Promise.all(addresses.map(async(address,i)=>{
      const role=['operator','holder','recipient'][i]
      const [okb,usdc,nonce,pending]=await Promise.all([
        client.getBalance({address,blockNumber:snapshot}),
        client.readContract({address:nativeUsdc,abi:tokenAbi,functionName:'balanceOf',args:[address],blockNumber:snapshot}),
        client.getTransactionCount({address,blockNumber:snapshot}),client.getTransactionCount({address,blockTag:'pending'}),
      ])
      assert(okb>=caps.journeys[role] && (i!==2 || usdc>=450000n))
      assert.equal(nonce,i===0?3:0)
      assert.equal(pending,nonce)
      return {role,address,okb:formatEther(okb),usdc:formatUnits(usdc,6),nonce}
    })),
    client.readContract({address:nativeUsdc,abi:tokenAbi,functionName:'allowance',args:[addresses[2],ledger],blockNumber:snapshot}),
    client.getGasPrice(),verifyLedger(client,ledger,circuitId,deploymentBlock),
    verifyLedger(client,ledger,circuitId,snapshot),verifyCircuit(client,circuitId,snapshot),
  ])
  assert.equal(receipt.status,'success')
  assert.equal(receipt.blockNumber,deploymentBlock)
  assert.equal(receipt.blockHash,blockHash)
  assert.equal(receipt.contractAddress.toLowerCase(),ledger.toLowerCase())
  assert.equal(transaction.from.toLowerCase(),signer.toLowerCase())
  assert.equal(transaction.to,null)
  assert.equal(transaction.nonce,2)
  assert.equal(transaction.value,0n)
  assert.equal(transaction.input,data)
  assert.equal(configuredAdapter.toLowerCase(),adapter.toLowerCase())
  assert.equal(keccak256(ledgerCode),registration.observations[0].runtimeHash)
  assert.equal(adapterCode,expectedAdapter.data)
  assert.equal(allowance,0n)
  assert(gasPrice<=20000001n)
  const cost=receipt.gasUsed*receipt.effectiveGasPrice+BigInt(raw.l1Fee??0)+BigInt(raw.operatorFeeConstant??0)+receipt.gasUsed*BigInt(raw.operatorFeeScalar??0)/1000000n
  return {snapshotHash:head.hash,ledgerRuntimeHash:keccak256(ledgerCode),adapterRuntimeHash:keccak256(adapterCode),wallets,cost,gasPrice,
    gasUsed:receipt.gasUsed,effectiveGasPrice:receipt.effectiveGasPrice}
}))
assert.deepEqual(observations[0],observations[1])
const result=observations[0]
assert(result.cost<=66000003300000n)
const cumulative=1994195481709774n+result.cost
const remaining=2500000000000000n-cumulative
assert(remaining>=270000000000000n)
console.log(JSON.stringify({chainId:196,rpcs,status:'success',hash,deploymentBlock,blockHash,ledger,adapter,signer,processor,circuitId,
  nativeUsdc,netlistHash:registration.netlistHash,allow:true,deny:false,creationCalldataHash:keccak256(data),snapshot,...result,
  deploymentOkb:formatEther(result.cost),cumulativeOkb:formatEther(cumulative),remainingOkb:formatEther(remaining),
},(_,value)=>typeof value==='bigint'?String(value):value,2))
