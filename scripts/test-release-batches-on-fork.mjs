import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,mkdirSync,readFileSync} from 'node:fs'
import {createServer} from 'node:net'
import {join} from 'node:path'
import {createPublicClient,createTestClient,createWalletClient,defineChain,encodeFunctionData,formatEther,http,parseAbi} from 'viem'
import {generatePrivateKey,privateKeyToAccount} from 'viem/accounts'
import {releaseEngine} from './release-batch-engine.mjs'
import {deployBatch,journeysBatch,nativeUsdc,registerBatch,transistors} from './release-batches.mjs'

const portProbe=createServer().listen(0,'127.0.0.1')
await once(portProbe,'listening')
const {port}=portProbe.address()
await new Promise(resolve=>portProbe.close(resolve))
const url='http://127.0.0.1:'+port
const block=77680227n
const chain=defineChain({id:196,name:'Isolated X Layer fork',nativeCurrency:{name:'OKB',symbol:'OKB',decimals:18},rpcUrls:{default:{http:[url]}}})
const fork=spawn('./node_modules/.bin/anvil',['--host','127.0.0.1','--port',String(port),'--chain-id','196',
  '--fork-url',process.env.XLAYER_RPC||'https://rpc.xlayer.tech','--fork-block-number',String(block),
  '--gas-price','20000001','--block-base-fee-per-gas','0','--silent'],{stdio:'ignore',detached:true})
const transport=http(url,{timeout:20000,retryCount:0})
const publicClient=createPublicClient({chain,transport})
const fixture=createTestClient({chain,transport,mode:'anvil'})
const writer=createWalletClient({chain,transport})
const accounts=Object.fromEntries(['operator','holder','recipient'].map(role=>[role,privateKeyToAccount(generatePrivateKey())]))
const wallets=Object.fromEntries(Object.entries(accounts).map(([role,account])=>[role,account.address]))
const work=mkdtempSync('/tmp/lastdrop-batch-test-')
const gasPrice=20000001n
const registerOnly=process.argv.includes('--register-only')
// Anvil quotes its own default gas price. Replay the verified X Layer quote in the
// loopback test; the production entrypoint always uses the actual public RPC quote.
const quotedClient={...publicClient,getGasPrice:async()=>gasPrice}
try {
  for(let attempt=0;attempt<50;attempt++) {
    try {if(await publicClient.getBlockNumber()===block) break}
    catch { /* Local startup. */ }
    if(attempt===49 || fork.exitCode!==null) throw Error('Fork did not start.')
    await new Promise(resolve=>setTimeout(resolve,500))
  }
  if(await publicClient.getChainId()!==196 || await publicClient.getBlockNumber()!==block) throw Error('Wrong local fork.')
  const funding={operator:2200000000000000n,holder:180000000000000n,recipient:150000000000000n}
  for(const [role,address] of Object.entries(wallets)) await fixture.setBalance({address,value:funding[role]})
  const mintAbi=parseAbi(['function mint(uint256,uint256) payable'])
  const mint=await writer.sendTransaction({account:accounts.operator,to:transistors,gas:90119n,gasPrice,
    data:encodeFunctionData({abi:mintAbi,functionName:'mint',args:[0n,495n]}),value:660000000000000n,type:'legacy'})
  const mintReceipt=await publicClient.waitForTransactionReceipt({hash:mint})
  if(mintReceipt.status!=='success') throw Error('Fork mint failed.')
  let spent=660000000000000n+mintReceipt.gasUsed*mintReceipt.effectiveGasPrice
  if(!registerOnly) {
  const payments=parseAbi(['function masterMinter() view returns(address)','function configureMinter(address,uint256) returns(bool)',
    'function mint(address,uint256) returns(bool)'])
  const minter=await publicClient.readContract({address:nativeUsdc,abi:payments,functionName:'masterMinter'})
  await fixture.impersonateAccount({address:minter})
  await fixture.setBalance({address:minter,value:10n**18n})
  // Use an isolated helper minter with no overlap with the approved actor nonces.
  const helper=privateKeyToAccount(generatePrivateKey())
  await fixture.setBalance({address:helper.address,value:10n**18n})
  const config=await writer.writeContract({account:minter,address:nativeUsdc,abi:payments,functionName:'configureMinter',
    args:[helper.address,461324n],gas:250000n,gasPrice,type:'legacy'})
  if((await publicClient.waitForTransactionReceipt({hash:config})).status!=='success') throw Error('Synthetic minter setup failed.')
  const fundingHash=await writer.writeContract({account:helper,address:nativeUsdc,abi:payments,functionName:'mint',
    args:[wallets.recipient,461324n],gas:250000n,gasPrice,type:'legacy'})
  if((await publicClient.waitForTransactionReceipt({hash:fundingHash})).status!=='success') throw Error('Synthetic USDC funding failed.')

  }
  console.error('Fork fixtures ready; replay gas quote '+gasPrice)
  const summaries=[]
  const reports=[]
  let registration,deployment,result
  for(const batch of registerOnly?['register']:['register','deploy','journeys']) {
    console.error('Testing batch '+batch)
    const directory=join(work,batch)
    const engine=releaseEngine({clients:[quotedClient,quotedClient],accounts,directory,batch,mintSpend:spent,report:line=>reports.push(line)})
    if(batch==='register') registration=await registerBatch(engine,wallets.operator,directory)
    if(batch==='deploy') deployment=await deployBatch(engine,registration)
    if(batch==='journeys') result=await journeysBatch(engine,deployment,wallets,directory)
    const cost=Object.values(engine.totals).reduce((a,b)=>a+b,0n)
    summaries.push({batch,okb:formatEther(cost),byRole:Object.fromEntries(Object.entries(engine.totals).map(([role,value])=>[role,formatEther(value)]))})
    // Replaying the register batch from its confirmed journal must not sign or submit anything.
    if(batch==='register') {
      const nonce=await publicClient.getTransactionCount({address:wallets.operator})
      const again=releaseEngine({clients:[quotedClient,quotedClient],accounts,directory,batch,mintSpend:spent,report:()=>{}})
      const recovered=await registerBatch(again,wallets.operator,directory)
      if(registration.receipt.transactionHash!==recovered.receipt.transactionHash ||
        nonce!==await publicClient.getTransactionCount({address:wallets.operator})) throw Error('Duplicate registration during resume.')
    }
    spent+=cost
  }
  const expected=registerOnly?1:21
  if(reports.filter(line=>line.includes(' confirmed at ')).length!==expected) throw Error('Unexpected signed release receipt count.')
  console.log(JSON.stringify({scope:'Isolated X Layer fork only',block:String(block),signedTransactionsAfterMint:expected,quotedGasPriceWei:String(gasPrice),
    duplicateRegistrationPrevented:true,circuitId:registration.circuitId,ledger:deployment?.ledger,policyAdapter:deployment?.policyAdapter,
    totalIncludingMintOkb:formatEther(spent),summaries,caseProof:result,reports},null,2))
} finally {
  if(fork.pid) {
    try { process.kill(-fork.pid,'SIGTERM') } catch(error) {if(error.code!=='ESRCH') throw error}
  }
}
