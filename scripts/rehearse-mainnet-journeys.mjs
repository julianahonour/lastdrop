import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,readFileSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {decodeEventLog,createPublicClient,createTestClient,createWalletClient,defineChain,formatEther,http} from 'viem'
import {journeysBatch} from './release-batches.mjs'
import {caps} from './release-batch-engine.mjs'

const deployment=JSON.parse(readFileSync('evidence/tapeout/mainnet-ledger.json'))
const wallets=Object.fromEntries(deployment.wallets.map(wallet=>[wallet.role,wallet.address]))
const block=BigInt(deployment.snapshot)
const price=BigInt(deployment.gasPrice)
const probe=createServer().listen(0,'127.0.0.1')
await once(probe,'listening')
const {port}=probe.address()
await new Promise(resolve=>probe.close(resolve))
const url='http://127.0.0.1:'+port
const chain=defineChain({id:196,name:'Local X Layer fork',nativeCurrency:{name:'OKB',symbol:'OKB',decimals:18},rpcUrls:{default:{http:[url]}}})
const transport=http(url,{timeout:30000,retryCount:0})
const primary=createPublicClient({chain,transport})
const fixture=createTestClient({chain,transport,mode:'anvil'})
const writer=createWalletClient({chain,transport})
const fork=spawn('./node_modules/.bin/anvil',['--host','127.0.0.1','--port',String(port),'--chain-id','196',
  '--fork-url',deployment.rpcs[0],'--fork-block-number',String(block),'--gas-price',String(price),'--block-base-fee-per-gas','0','--silent'],{stdio:'ignore'})
const directory=mkdtempSync('/tmp/lastdrop-mainnet-journeys-')
const spend={operator:0n,holder:0n,recipient:0n}
const receipts=[]
try {
  for(let attempt=0;attempt<60;attempt++) {
    try { if(await primary.getBlockNumber()===block) break } catch { /* Local startup. */ }
    if(attempt===59 || fork.exitCode!==null) throw Error('Fork did not start.')
    await new Promise(resolve=>setTimeout(resolve,500))
  }
  assert.equal((await primary.getBlock({blockNumber:block})).hash,deployment.snapshotHash)
  for(const address of Object.values(wallets)) await fixture.impersonateAccount({address})
  const engine={primary,others:[],async step(key,role,request) {
    const tx={...request,account:wallets[role],value:0n}
    await primary.call(tx)
    const estimate=await primary.estimateGas(tx)
    const gas=estimate*120n/100n
    assert(spend[role]+gas*price<=caps.journeys[role])
    const hash=await writer.sendTransaction({...tx,gas,gasPrice:price,type:'legacy'})
    const receipt=await primary.waitForTransactionReceipt({hash})
    assert.equal(receipt.status,'success')
    spend[role]+=receipt.gasUsed*receipt.effectiveGasPrice
    receipts.push({key,role,hash,block:String(receipt.blockNumber),gasUsed:String(receipt.gasUsed)})
    writeFileSync(directory+'/'+key+'.json','{}')
    return receipt
  }}
  const result=await journeysBatch(engine,deployment,wallets,directory)
  assert.equal(receipts.length,19)
  const {abi}=JSON.parse(readFileSync('out/LastDrop.sol/LastDrop.json'))
  const giftId=BigInt(result.cases.gift.rootId)
  const now=(await primary.getBlock()).timestamp
  const requestHash=await writer.writeContract({address:deployment.ledger,abi,functionName:'requestRedemption',
    args:[giftId,1,now+300n],account:wallets.holder,gas:200000n,gasPrice:price,type:'legacy'})
  const request=await primary.waitForTransactionReceipt({hash:requestHash})
  assert.equal(request.status,'success')
  const {args:{requestId}}=decodeEventLog({abi,eventName:'RedemptionRequested',data:request.logs[0].data,topics:request.logs[0].topics})
  await fixture.setNextBlockTimestamp({timestamp:BigInt(result.expiry)})
  await fixture.mine({blocks:1})
  for(const [role,functionName,args] of [['holder','transfer',[giftId,wallets.recipient,1]],['operator','redeem',[requestId]]]) {
    await assert.rejects(primary.simulateContract({address:deployment.ledger,abi,account:wallets[role],functionName,args}),/Expired/)
    result.policyChecks.push({label:functionName+' after expiry',error:'Expired',execution:'fork read-only'})
  }
  console.log(JSON.stringify({scope:'Isolated loopback fork using deployed mainnet ledger and funded wallet state',
    block:String(block),ledger:deployment.ledger,gasPriceWei:String(price),byRole:Object.fromEntries(Object.entries(spend).map(([role,value])=>[role,formatEther(value)])),
    totalOkb:formatEther(Object.values(spend).reduce((a,b)=>a+b,0n)),receipts,...result},null,2))
} finally {
  fork.kill('SIGTERM')
}
