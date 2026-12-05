import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFileSync } from 'node:fs'
import { createPublicClient, createWalletClient, http, parseAbi } from 'viem'
import { foundry } from 'viem/chains'

const rpc = 'http://127.0.0.1:18545'
const child = spawn('anvil',['--host','127.0.0.1','--port','18545','--silent'],{stdio:'inherit'})
let web
const stop = () => { web?.kill(); child.kill() }
process.on('SIGINT',stop)
process.on('SIGTERM',stop)
try {
  const client = createPublicClient({chain:foundry,transport:http(rpc,{retryCount:0})})
  const writer = createWalletClient({chain:foundry,transport:http(rpc,{retryCount:0})})
  let accounts
  for (let i=0;i<30;i++) {
    try { accounts=await writer.getAddresses(); break }
    catch { await new Promise(resolve=>setTimeout(resolve,100)) }
  }
  if (!accounts) throw Error('Local Anvil did not start.')
  const [account] = accounts
  async function deploy(source, name, args=[]) {
    const artifact = JSON.parse(readFileSync(`out/${source}/${name}.json`))
    const hash = await writer.deployContract({account,abi:artifact.abi,bytecode:artifact.bytecode.object,args})
    const receipt = await client.waitForTransactionReceipt({hash})
    if (!receipt.contractAddress || receipt.status !== 'success') throw Error('Deployment failed for '+name)
    return receipt.contractAddress
  }
  const policy=await deploy('LastDrop.t.sol','LocalPolicy')
  const token=await deploy('LastDrop.t.sol','LocalToken')
  const ledger=await deploy('LastDrop.sol','LastDropLedger',[policy,token])
  const tokenAbi=parseAbi(['function mint(address,uint256)'])
  const testFaucet=await writer.writeContract({account,address:token,abi:tokenAbi,functionName:'mint',args:[accounts[5],10_000_000n]})
  if ((await client.waitForTransactionReceipt({hash:testFaucet})).status !== 'success') throw Error('Test token funding failed.')
  web=spawn('vite',['--host','127.0.0.1','--port','4174','--strictPort'],{
    stdio:'inherit',env:{...process.env,VITE_LEDGER_ADDRESS:ledger,VITE_CHAIN_ID:'31337',VITE_RPC_URL:rpc}
  })
  const [result]=await once(web,'exit')
  if (result) process.exitCode=result
} finally {
  stop()
}
