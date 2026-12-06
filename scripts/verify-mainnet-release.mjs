import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createPublicClient,decodeEventLog,formatEther,formatUnits,http,parseAbi} from 'viem'
import {verifyCircuit,verifyLedger} from './release-batches.mjs'

const read=path=>JSON.parse(readFileSync(path))
const evidence='evidence/tapeout/'
const deploy=read(evidence+'mainnet-ledger.json')
const {ledger,nativeUsdc,adapter,processor,netlistHash,deploymentBlock}=deploy
const directory='keystores/lastdrop-release-batches/journeys/'
const summary=read(directory+'summary.json')
const {abi}=read('out/LastDrop.sol/LastDrop.json')
const stages=['mainnet-mint','mainnet-registration','mainnet-ledger'].map(name=>read(evidence+name+'.json'))
const actions=[
 ['merchant','MerchantRegistered'],['service','ServiceCreated'],['package-10','PackageCreated'],['issue-10','Issued'],
 ['request-4','RedemptionRequested'],['redeem-4','Redeemed'],['transfer-3','Moved'],['request-direct','RedemptionRequested'],
 ['redeem-direct','Redeemed'],['offer','OfferCreated'],['approve','Approval'],['accept','Sold'],
 ['request-purchased','RedemptionRequested'],['redeem-purchased','Redeemed'],['package-5','PackageCreated'],
 ['issue-5','Issued'],['gift-2','Moved'],['request-gift','RedemptionRequested'],['redeem-gift','Redeemed'],
]
const journal=actions.map(([name,event])=>({name,event,...read(directory+name+'.json')}))
const tokenAbi=parseAbi([
 'function balanceOf(address) view returns(uint256)','function allowance(address,address) view returns(uint256)',
 'event Transfer(address indexed from,address indexed to,uint256 value)','event Approval(address indexed owner,address indexed spender,uint256 value)',
])
const [operator,holder,buyer]=deploy.wallets.map(wallet=>wallet.address)
const same=(a,b)=>a?.toLowerCase()===b?.toLowerCase()
const decode=(receipt,address,definition)=>receipt.logs.filter(log=>same(log.address,address))
 .flatMap(log=>{try{return [decodeEventLog({abi:definition,data:log.data,topics:log.topics})]}catch{return []}})
const clients=deploy.rpcs.map(url=>createPublicClient({transport:http(url,{retryDelay:850,retryCount:5})}))
const tips=await Promise.all(clients.map(client=>client.getBlockNumber()))
const snapshot=tips[0]<tips[1]?tips[0]:tips[1]
const collect=async client=>{
 assert.equal(await client.getChainId(),196)
 const confirmationBlock=await client.getBlock({blockNumber:snapshot})
 assert(snapshot-BigInt(summary.lastBlock)>=11n,'Waiting for 12 confirmations')
 await verifyCircuit(client,24n,snapshot)
 assert(same(await verifyLedger(client,ledger,24n,snapshot),adapter))
 const receipts=[]
 for(const [index,step] of [...stages,...journal].entries()){
   const {hash}=step
   const raw=await client.request({method:'eth_getTransactionReceipt',params:[hash]})
   const receipt=await client.getTransactionReceipt({hash})
   const tx=await client.getTransaction({hash})
   const block=await client.getBlock({blockNumber:receipt.blockNumber})
   assert.equal(receipt.status,'success')
   assert.equal(block.hash,receipt.blockHash)
   const cost=tx.value+receipt.gasUsed*receipt.effectiveGasPrice+BigInt(raw.l1Fee??0)+BigInt(raw.operatorFeeConstant??0)+receipt.gasUsed*BigInt(raw.operatorFeeScalar??0)/1000000n
   if(step.request){
     assert(same(tx.from,step.request.from)&&same(tx.to,step.request.to))
     assert.equal(tx.input,step.request.data)
     assert.equal(tx.nonce,step.request.nonce)
     assert.equal(tx.value,0n)
     assert(cost<=BigInt(step.maximum))
   } else {
     assert.equal(receipt.blockHash,step.blockHash)
     assert(same(tx.from,operator))
   }
   const events=[...decode(receipt,ledger,abi),...decode(receipt,nativeUsdc,tokenAbi)]
   if(step.event) assert(events.some(event=>event.eventName===step.event))
   receipts.push({name:step.name??['mint','register','deploy'][index],hash,block:receipt.blockNumber,blockHash:block.hash,
     timestamp:block.timestamp,from:tx.from,to:tx.to,status:receipt.status,gasUsed:receipt.gasUsed,okb:formatEther(cost),cost,events})
 }
 assert.equal(new Set(receipts.map(row=>row.hash)).size,22)
 const row=name=>receipts.find(entry=>entry.name===name)
 assert.equal(String(row('redeem-gift').block),summary.lastBlock)
 const args=(name,event)=>row(name).events.find(entry=>entry.eventName===event).args
 const approve=args('approve','Approval')
 assert(same(approve.owner,buyer)&&same(approve.spender,ledger)&&approve.value===450000n)
 const sale=args('accept','Sold')
 assert.equal(sale.price,450000n)
 assert.equal(sale.merchantFee,45000n)
 assert(same(sale.buyer,buyer))
 const payments=row('accept').events.filter(event=>event.eventName==='Transfer').map(event=>event.args)
 assert.equal(payments.length,2)
 for(const [to,value] of [[holder,405000n],[operator,45000n]]) assert(payments.some(payment=>same(payment.from,buyer)&&same(payment.to,to)&&payment.value===value))
 assert.equal(row('gift-2').events.filter(event=>event.eventName==='Transfer').length,0)
 const token=(functionName,args,blockNumber)=>client.readContract({address:nativeUsdc,abi:tokenAbi,functionName,args,blockNumber})
 const before=row('accept').block-1n
 const after=row('accept').block
 for(const [address,delta] of [[operator,45000n],[holder,405000n],[buyer,-450000n]]) {
   assert.equal(await token('balanceOf',[address],after)-await token('balanceOf',[address],before),delta)
 }
 assert.equal(await token('allowance',[buyer,ledger],row('approve').block),450000n)
 assert.equal(await token('allowance',[buyer,ledger],after),0n)
 const readLedger=(functionName,args,blockNumber)=>client.readContract({address:ledger,abi,functionName,args,blockNumber})
 const lots=[]
 for(const [rootId,ids,balances,issued,redeemed,moves,cap,limit,fee,resale] of [
   [1n,[1n,2n,3n],[0,2,2],10,6,2,6,2,1000,true],[4n,[4n,5n],[3,1],5,1,1,2,1,0,false],
 ]){
   const blockNumber=row('redeem-gift').block
   const root=await readLedger('roots',[rootId],blockNumber)
   const lotRows=[]
   for(const id of ids) lotRows.push(await readLedger('lots',[id],blockNumber))
   const packageId=lotRows[0][1]
   const terms=await readLedger('packages',[packageId],blockNumber)
   assert.deepEqual(root,[redeemed,moves])
   assert.deepEqual(terms.slice(1),[BigInt(summary.expiry),issued,cap,fee,limit,true,resale])
   assert.deepEqual(lotRows.map(lot=>lot[5]),balances)
   assert(lotRows.every(lot=>lot[1]===packageId&&lot[2]===rootId))
   assert(lotRows.every((lot,i)=>same(lot[0],i===0?holder:buyer)))
   assert.equal(redeemed+balances.reduce((a,b)=>a+b,0),issued)
   lots.push({rootId,packageId,issued,redeemed,expiry:terms[1],terms,balances})
 }
 assert.deepEqual(await Promise.all([4n,5n].map(async id=>(await readLedger('lots',[id],row('gift-2').block))[5])),[3,2])
 const checks=[
   ['Insufficient balance',holder,'transfer',[1n,buyer,4],row('redeem-direct').block,'PolicyDenied'],
   ['Restricted buyer',operator,'acceptOffer',[1n,450000n],row('offer').block,'Unauthorized'],
   ['Transfer budget exhausted',buyer,'transfer',[3n,holder,1],row('accept').block,'PolicyDenied'],
   ['Double redemption',operator,'redeem',[args('request-purchased','RedemptionRequested').requestId],row('redeem-purchased').block,'Invalid'],
   ['Transfer cap',holder,'transfer',[4n,buyer,3],row('issue-5').block,'PolicyDenied'],
   ['Zero quantity',holder,'transfer',[4n,buyer,0],row('issue-5').block,'PolicyDenied'],
 ]
 for(const [label,account,functionName,args,blockNumber,error] of checks) {
   await assert.rejects(client.simulateContract({address:ledger,abi,account,functionName,args,blockNumber}),new RegExp(error),label)
 }
 if(confirmationBlock.timestamp>=BigInt(summary.expiry)){
   await assert.rejects(client.simulateContract({address:ledger,abi,account:holder,functionName:'transfer',args:[4n,buyer,1],blockNumber:snapshot}),/Expired/)
   checks.push(['Expired entitlement transfer',holder,'transfer',[4n,buyer,1],snapshot,'Expired'])
 }
 const wallets=[]
 for(const wallet of deploy.wallets){
   const {role,address}=wallet
   wallets.push({role,address,okb:formatEther(await client.getBalance({address,blockNumber:snapshot})),
     usdc:formatUnits(await token('balanceOf',[address],snapshot),6),nonce:await client.getTransactionCount({address,blockNumber:snapshot})})
 }
 return {snapshotHash:confirmationBlock.hash,receipts,wallets,lots,policyChecks:checks.map(([label,,, ,block,error])=>({label,block,error,execution:'mainnet read-only'}))}
}
const [result,peer]=await Promise.all(clients.map(collect))
assert.deepEqual(result,peer)
const sum=rows=>rows.reduce((total,row)=>total+row.cost,0n)
const cumulative=sum(result.receipts)
const batch=sum(result.receipts.slice(3))
const remaining=2500000000000000n-cumulative
assert.equal(formatEther(batch),summary.spendOkb)
assert.equal(formatEther(remaining),summary.remainingEnvelopeOkb)
assert(batch<=270000000000000n && remaining>=0n)
const cases=Object.fromEntries(Object.entries(summary.cases).map(([name,value])=>[name,value]))
assert.equal(new Set([...cases.recovery.transactions,...cases.gift.transactions]).size,18)
assert.deepEqual(new Set([...cases.recovery.transactions,...cases.gift.transactions]),new Set(result.receipts.slice(3).filter(row=>row.name!=='approve').map(row=>row.hash)))
console.log(JSON.stringify({chainId:196,ledger,adapter,processor,circuitId:24,netlistHash,deploymentBlock,rpcs:deploy.rpcs,snapshot,
 cumulativeOkb:formatEther(cumulative),batchOkb:formatEther(batch),remainingOkb:formatEther(remaining),settlement:summary.settlement,
 cases,...result},(_,value)=>typeof value==='bigint'?String(value):value,2))
