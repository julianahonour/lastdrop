import {execFileSync, spawn} from 'node:child_process'
import {readFileSync, statSync, writeFileSync} from 'node:fs'
import {arch} from 'node:process'
import {createPublicClient, encodeFunctionData, formatEther, getAddress, http, keccak256, parseAbi, parseTransaction, recoverTransactionAddress} from 'viem'

const sender = '0x2dFA9a152F2C9441e96Ed5307733F717E3165426'
const processor = '0x7335a50819d44402e3D5E00239bBB80A13E7308F'
const destination = '0xe45D5a9B01582204f597eB0BE44d6e0a335CA6db'
const key = 'keystores/lastdrop-mainnet'
const rpc = ['https://rpc.xlayer.tech','https://xlayerrpc.okx.com']
const clients = rpc.map(url=>createPublicClient({transport:http(url,{timeout:15000,retryCount:0})}))
const value = 660000000000000n
const gas = 90119n
const gasPrice = 20000001n
const abi = parseAbi(['function mint(uint256,uint256) payable','function balanceOf(address,uint256) view returns(uint256)'])
const data = encodeFunctionData({abi,functionName:'mint',args:[0n,495n]})
const request = {account:sender,to:destination,data,value}

async function preflight() {
  const quotes = await Promise.all(rpc.map(url=>JSON.parse(execFileSync(process.execPath,['scripts/deployment-quote.mjs'],{
    env:{...process.env,XLAYER_RPC:url,LASTDROP_PROCESSOR:processor},encoding:'utf8',
  }))))
  for(const quote of quotes) {
    if(quote.chainId!==196 || quote.transistors!==destination || quote.calls[0].data!==data ||
      BigInt(quote.calls[0].valueWei)!==value || BigInt(quote.remainingSupply)<495n) throw Error('TapeOut configuration changed.')
  }
  await Promise.all(clients.map(async client=>{
    const [chainId, latest, pending, balance, nand, estimate, price] = await Promise.all([
      client.getChainId(),client.getTransactionCount({address:sender,blockTag:'latest'}),client.getTransactionCount({address:sender,blockTag:'pending'}),
      client.getBalance({address:sender}),client.readContract({address:destination,abi,functionName:'balanceOf',args:[sender,0n]}),
      client.estimateGas(request),client.getGasPrice(),client.call(request),
    ])
    if(chainId!==196 || latest!==0 || pending!==0 || nand!==0n) throw Error('Unexpected nonce, NAND balance or chain. Inspect before retrying.')
    if(estimate>gas || price>gasPrice || balance<value+gas*gasPrice) throw Error('The approved gas or balance limit changed.')
  }))
}

async function sign() {
  const cast = './node_modules/@foundry-rs/cast-linux-'+({x64:'amd64',arm64:'arm64'}[arch])+'/bin/cast'
  const env=Object.fromEntries(Object.entries(process.env).filter(([name])=>!name.startsWith('ETH_') && name!=='CAST_PASSWORD'))
  const child=spawn(cast,['mktx','--rpc-url',rpc[0],'--chain','196','--nonce','0','--legacy','--gas-price',String(gasPrice),
    '--gas-limit',String(gas),'--value',String(value),'--keystore',key,destination,'mint(uint256,uint256)','0','495'],
    {stdio:['inherit','pipe','inherit'],env})
  return new Promise((resolve,reject)=>{
    let result=''
    child.stdout.setEncoding('utf8').on('data',chunk=>{ result+=chunk })
    child.once('error',reject)
    child.once('close',code=>code===0 && /^0x[0-9a-fA-F]+$/.test(result.trim()) ? resolve(result.trim()) : reject(Error('Local signing failed. Nothing was submitted.')))
  })
}

async function run() {
  if(!process.stdin.isTTY) throw Error('Run in your interactive Ubuntu terminal for the hidden keystore prompt.')
  const parsed = JSON.parse(readFileSync(key,'utf8'))
  if(!statSync(key).isFile() || (statSync(key).mode&0o077)!==0 || parsed.version!==3 || !parsed.crypto?.ciphertext ||
     getAddress(readFileSync(key+'.address','utf8').trim())!==sender) throw Error('The expected private encrypted keystore is unavailable.')
  await preflight()
  console.log('Approved 495-NAND mint on X Layer. Maximum total '+formatEther(value+gas*gasPrice)+' OKB.')
  const signed=await sign()
  const tx=parseTransaction(signed)
  if(await recoverTransactionAddress({serializedTransaction:signed})!==sender || tx.type!=='legacy' ||
    tx.chainId!==196 || tx.nonce!==0 || getAddress(tx.to)!==destination || tx.data!==data ||
    tx.value!==value || tx.gas!==gas || tx.gasPrice!==gasPrice) throw Error('Recovered transaction differs from the approved mint.')
  await preflight()
  const oracleAbi=parseAbi(['function getL1Fee(bytes) view returns(uint256)'])
  for(const client of clients) {
    const l1=await client.readContract({address:'0x420000000000000000000000000000000000000F',abi:oracleAbi,functionName:'getL1Fee',args:[signed]})
    if(l1!==0n) throw Error('An additional L1 fee appeared. Nothing was submitted.')
  }
  const hash=keccak256(signed)
  writeFileSync('keystores/lastdrop-mint-submission.json',JSON.stringify({hash,chainId:196,submittedAt:new Date().toISOString()})+'\n',{flag:'wx',mode:0o600})
  console.log('Expected transaction hash '+hash)
  try {
    if(await clients[0].sendRawTransaction({serializedTransaction:signed})!==hash) throw Error()
  } catch {
    throw Error('Submission result is uncertain. Check the recorded hash before any retry.')
  }
  console.log('Broadcast accepted. Awaiting receipt verification.')
}

run().catch(error=>{
  // Provider diagnostics can include the signed payload. Print only the short message or our local errors.
  console.error(error.shortMessage ? 'An RPC check failed. Inspect the local transaction hash before retrying.' : error.message)
  process.exitCode=1
})
