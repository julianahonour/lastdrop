import {existsSync,lstatSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createPublicClient,formatEther,formatUnits,getAddress,http,parseAbi,parseEther} from 'viem'
import {caps,releaseEngine} from './release-batch-engine.mjs'
import {deployBatch,journeysBatch,nativeUsdc,registerBatch} from './release-batches.mjs'
import {privatePrompt,unlockWallet} from './release-wallet-session.mjs'

const batch=process.argv[2]
const root='keystores/lastdrop-release-batches'
const endpoints=['https://rpc.xlayer.tech','https://xlayerrpc.okx.com']
const clients=endpoints.map(url=>createPublicClient({transport:http(url,{timeout:16000,retryCount:0})}))
const [primary]=clients
const paths={operator:'keystores/lastdrop-mainnet',holder:'keystores/lastdrop-holder',recipient:'keystores/lastdrop-buyer'}
const wallets={
  operator:'0x2dFA9a152F2C9441e96Ed5307733F717E3165426',
  holder:'0x9F543006fe7F1E38af4117692768A21ff40C87d9',
  recipient:'0x32d29D8aCFE73E66DB6Cb9F893900B5c45A56DA6',
}
const summaryPath=name=>join(root,name,'summary.json')
const commands={
  register:'Register the pinned circuit on processor #180. Native value 0.00130 OKB. No ERC-20 approval.',
  deploy:'Deploy LastDrop using the verified registration receipt. Deploys its policy adapter internally. No native value or ERC-20 approval.',
  journeys:'Execute 19 ledger and payment actions in original release order. Native value zero. Buyer approves exactly 0.45 native USDC to the verified ledger.',
}
const plan=JSON.parse(readFileSync('evidence/tapeout/mainnet-unsigned-release.json'))

async function priorSpend(hash,from,expectedBlock) {
  let cost
  for(const client of clients) {
    const [chain,receipt,tx,raw]=await Promise.all([client.getChainId(),client.getTransactionReceipt({hash}),client.getTransaction({hash}),
      client.request({method:'eth_getTransactionReceipt',params:[hash]})])
    const total=tx.value+receipt.gasUsed*receipt.effectiveGasPrice+BigInt(raw.l1Fee??0)+BigInt(raw.operatorFee??0)
    if(chain!==196 || receipt.status!=='success' || receipt.blockHash!==expectedBlock ||
       tx.from.toLowerCase()!==from.toLowerCase() || (cost!==undefined && total!==cost)) throw Error('Prior receipt or expenditure does not reconcile.')
    cost=total
  }
  return cost
}

async function balances() {
  const heights=await Promise.all(clients.map(c=>c.getBlockNumber({cacheTime:0})))
  const blockNumber=heights[0]<heights[1]?heights[0]:heights[1]
  const tokenAbi=parseAbi(['function balanceOf(address) view returns(uint256)'])
  const entries=await Promise.all(Object.entries(wallets).map(async ([role,address])=>{
    const results=await Promise.all(clients.map(c=>Promise.all([c.getBalance({address,blockNumber}),
      c.readContract({address:nativeUsdc,abi:tokenAbi,functionName:'balanceOf',args:[address],blockNumber})])))
    const [[okb,usdc],[otherOkb,otherUsdc]]=results
    if(okb!==otherOkb || usdc!==otherUsdc) throw Error('Balance mismatch across official RPCs.')
    return {role,address,okb:formatEther(okb),usdc:formatUnits(usdc,6)}
  }))
  return {block:String(blockNumber),wallets:entries}
}

async function main(){
  if(!caps[batch]) throw Error('Usage: node scripts/run-release-batch.mjs register|deploy|journeys [--execute]')
  const roleCaps=Object.fromEntries(Object.entries(caps[batch]).map(([role,value])=>[role,formatEther(value)]))
  console.log(commands[batch])
  console.log('Maximum OKB by role:',roleCaps)
  const stages=batch==='register'?[]:batch==='deploy'?['register']:['register','deploy']
  if(batch==='register') console.log('Approved processor destination: '+plan.transactions[1].to)
  if(batch==='journeys') {
    console.log(JSON.stringify(plan.transactions.slice(3).map(row=>({signer:row.signer,to:row.to,functionName:row.functionName,args:row.args})),null,2))
  }
  if(!process.argv.includes('--execute')) return
  if(!process.stdin.isTTY) throw Error('Use an interactive Ubuntu terminal for hidden input.')
  for(const [role,path] of Object.entries(paths)) {
    if(getAddress(readFileSync(path+'.address','utf8').trim())!==wallets[role]) throw Error('Keystore identity sidecar differs.')
  }
  const mint=JSON.parse(readFileSync('evidence/tapeout/mainnet-mint.json','utf8'))
  if(mint.hash!=='0x652e3cd6d72fdb3372ed1b5b50617ab808f6d6583cf78d2050642ab598b3761d') throw Error('The verified NAND mint is required.')
  let accumulated=await priorSpend(mint.hash,wallets.operator,mint.blockHash)
  const previous={}
  for(const stage of stages) {
    previous[stage]=JSON.parse(readFileSync(summaryPath(stage),'utf8'))
    if(previous[stage].chainId!==196) throw Error('Prior stage is not mainnet evidence.')
    accumulated+=await priorSpend(previous[stage].hash,wallets.operator,previous[stage].blockHash)
  }
  if(accumulated+Object.values(caps[batch]).reduce((a,b)=>a+b,0n)>parseEther('0.00250')) throw Error('Batch maximum exceeds remaining release envelope.')
  const directory=join(root,batch)
  mkdirSync(directory,{recursive:true,mode:0o700})
  if(existsSync(summaryPath(batch))) throw Error('Batch already completed. Inspect its local public summary.')
  const accounts={}
  try {
    const password=privatePrompt('Deployment wallet passphrase (hidden): ')
    try { accounts.operator=unlockWallet(paths.operator,password) }
    finally { password.fill(0) }
    if(batch==='journeys') {
      const demo=privatePrompt('Holder and buyer shared demo passphrase (hidden): ')
      try {
        accounts.holder=unlockWallet(paths.holder,demo)
        accounts.recipient=unlockWallet(paths.recipient,demo)
      } finally {demo.fill(0)}
    }
    for(const [role,account] of Object.entries(accounts)) {
      if(account.address!==wallets[role] || !lstatSync(paths[role]).isFile()) throw Error('Recovered wallet differs from the approved role.')
    }
    const engine=releaseEngine({clients,accounts,directory,batch,mintSpend:accumulated})
    const result=batch==='register' ? await registerBatch(engine,wallets.operator,directory)
      : batch==='deploy' ? await deployBatch(engine,previous.register)
        : await journeysBatch(engine,previous.deploy,wallets,directory)
    const {receipt,...details}=result
    const spend=Object.values(engine.totals).reduce((a,b)=>a+b,0n)
    const summary={chainId:196,batch,...details,...(receipt?{hash:receipt.transactionHash,block:String(receipt.blockNumber),blockHash:receipt.blockHash}:{}),
      spendOkb:formatEther(spend),remainingEnvelopeOkb:formatEther(parseEther('0.00250')-accumulated-spend),balances:await balances()}
    writeFileSync(summaryPath(batch),JSON.stringify(summary,null,2)+'\n',{flag:'wx',mode:0o600})
    console.log(JSON.stringify(summary,null,2))
  } finally {
    for(const role of Object.keys(accounts)) delete accounts[role]
  }
}
try { await main() }
catch(error) {
  console.error(error.shortMessage ? 'An RPC check failed. Inspect the journal before retrying.' : error.message)
  process.exitCode=1
}
