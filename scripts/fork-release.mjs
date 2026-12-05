import { spawn } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createServer } from 'node:net'
import { once } from 'node:events'
import { createPublicClient, createTestClient, createWalletClient, decodeEventLog, defineChain, formatEther, http, parseAbi, serializeTransaction } from 'viem'
const source = process.env.XLAYER_RPC || 'https://rpc.xlayer.tech'
const block = '77680227'
const probe = createServer().listen(0,'127.0.0.1')
await once(probe,'listening')
const port = probe.address().port
await new Promise(resolve=>probe.close(resolve))
const chain = defineChain({id:196,name:'X Layer local fork',nativeCurrency:{name:'OKB',symbol:'OKB',decimals:18},
  rpcUrls:{default:{http:[`http://127.0.0.1:${port}`]}}})
const transport = http(chain.rpcUrls.default.http[0],{timeout:120000,retryCount:0})
const fork = spawn('./node_modules/.bin/anvil',['--host','127.0.0.1','--port',String(port),'--chain-id','196','--fork-url',source,'--fork-block-number',block,'--silent'],{stdio:'ignore',detached:true})
const quote = JSON.parse(readFileSync(process.env.LASTDROP_QUOTE || 'evidence/tapeout/mainnet-readonly-quote.json'))
const build = JSON.parse(readFileSync('out/LastDrop.sol/LastDrop.json'))
const oracle = '0x420000000000000000000000000000000000000F'
const oracleAbi = parseAbi(['function getL1Fee(bytes) view returns (uint256)'])
const rows = []
try {
  const reader = createPublicClient({chain,transport})
  const writer = createWalletClient({chain,transport})
  let accounts
  for (let i=0;i<120;i++) {
    try { accounts = await writer.getAddresses(); break }
    catch { if (fork.exitCode !== null) break; await new Promise(resolve=>setTimeout(resolve,500)) }
  }
  if (fork.exitCode !== null || !accounts || await reader.getChainId() !== 196 || String(await reader.getBlockNumber()) !== block)
    throw Error('Expected a fresh pinned loopback fork')
  const operator='0x0000000000000000000000000000000000000d09'
  const seller='0x0000000000000000000000000000000000000a11'
  const buyer='0x0000000000000000000000000000000000000b09'
  const testClient=createTestClient({chain,transport,mode:'anvil'})
  for (const address of [operator,seller,buyer]) {
    if ((await reader.getCode({address}))?.length > 2) throw Error('Expected an empty controlled fork address')
    await testClient.impersonateAccount({address})
    await testClient.setBalance({address,value:10n**18n})
  }
  const roles = {[operator]:'operator', [seller]:'holder', [buyer]:'recipient'}
  const publicReader = createPublicClient({transport:http(source)})
  const liveGasPrice = await publicReader.getGasPrice()
  const hasOracle = (await publicReader.getCode({address:oracle}))?.length > 2

  async function record(action,account,hash) {
    const receipt = await reader.waitForTransactionReceipt({hash})
    if (receipt.status !== 'success') throw Error(action+' reverted inside the fork')
    let l1Fee
    if (hasOracle) {
      const tx = await reader.getTransaction({hash})
      const signingShape = {type:'eip1559',chainId:196,nonce:tx.nonce,gas:tx.gas,
        maxFeePerGas:tx.maxFeePerGas ?? liveGasPrice,maxPriorityFeePerGas:tx.maxPriorityFeePerGas ?? 0n,
        to:tx.to ?? undefined,value:tx.value,data:tx.input}
      const raw = serializeTransaction(signingShape)
      l1Fee = await publicReader.readContract({address:oracle,abi:oracleAbi,functionName:'getL1Fee',args:[raw]}).catch(()=>undefined)
    }
    rows.push({action,signingRole:roles[account],forkTransaction:hash,gasUsed:String(receipt.gasUsed),l1FeeWei:l1Fee?.toString() ?? null})
    return receipt
  }
  const processorAbi=parseAbi(['function nextId() view returns(uint256)'])
  for (const call of quote.calls) {
    const tx={account:operator,to:call.to,value:BigInt(call.valueWei),data:call.data}
    const gas=await reader.estimateGas(tx)
    const hash=await writer.sendTransaction({...tx,gas:gas*5n/4n})
    await record(call.action,operator,hash)
  }
  const circuitId=await reader.readContract({address:quote.processor,abi:processorAbi,functionName:'nextId'})
  const deployHash=await writer.deployContract({account:operator,abi:build.abi,args:[quote.processor,circuitId],bytecode:build.bytecode.object,gas:4_000_000n})
  const {contractAddress:ledger}=await record('Deploy LastDrop and its policy adapter',operator,deployHash)
  const abi=build.abi
  async function write(action,account,functionName,args) {
    const request=await reader.simulateContract({address:ledger,abi,account,functionName,args})
    const gas=await reader.estimateContractGas({address:ledger,abi,account,functionName,args})
    return record(action,account,await writer.writeContract({...request.request,gas:gas*5n/4n}))
  }
  const now=(await reader.getBlock()).timestamp
  const expiry=now+86400n*3n
  const deadline=now+3600n
  await write('Register controlled merchant',operator,'registerMerchant',['LastDrop controlled demo'])
  await write('Create coworking service',operator,'createService',['Coworking day pass'])
  await write('Create ten-day package',operator,'createPackage',[{service:1n,expiry,units:10,maxPerTransfer:6,feeBps:1000,
    transferLimit:2,transferable:true,resale:true}])
  await write('Issue ten days',operator,'issue',[1n,seller])
  await write('Holder requests four-day redemption',seller,'requestRedemption',[1n,4,deadline])
  await write('Merchant redeems four days',operator,'redeem',[1n])
  await write('Holder transfers three of six',seller,'transfer',[1n,buyer,3])
  await write('Recipient requests redemption',buyer,'requestRedemption',[2n,1,deadline])
  await write('Merchant redeems recipient day',operator,'redeem',[2n])
  const read=(functionName,args)=>reader.readContract({address:ledger,abi,functionName,args})
  const [parent,child,root] = await Promise.all([read('lots',[1n]),read('lots',[2n]),read('roots',[1n])])
  if (parent[5]!==3 || child[5]!==2 || root[0]!==5 || root[1]!==1) throw Error('Fork lifecycle state mismatch')
  let rejected=false
  try { await reader.simulateContract({address:ledger,abi,account:seller,functionName:'transfer',args:[1n,buyer,4]}) }
  catch(error) { rejected=String(error).includes('PolicyDenied'); if (!rejected) throw error }
  if (!rejected) throw Error('Excessive transfer should fail')
  const baseRows = rows.length
  const salePrice = 450000n
  // Fork-only setup. The toy balances are minted by locally impersonating the token's master minter.
  // These setup calls never belong in the public release sequence or the funding quote.
  const usdcAbi = parseAbi(['function masterMinter() view returns(address)','function configureMinter(address,uint256) returns(bool)',
    'function mint(address,uint256) returns(bool)','function approve(address,uint256) returns(bool)','function balanceOf(address) view returns(uint256)'])
  const usdc = {address:quote.payment,abi:usdcAbi}
  const minter = await reader.readContract({...usdc,functionName:'masterMinter'})
  await testClient.impersonateAccount({address:minter})
  await testClient.setBalance({address:minter,value:10n**18n})
  async function tokenWrite(action,account,functionName,args,include) {
    const request=await reader.simulateContract({...usdc,account,functionName,args})
    if (!request.result) throw Error(action+' returned false')
    const gas=await reader.estimateContractGas({...usdc,account,functionName,args})
    const hash=await writer.writeContract({...request.request,gas:gas*5n/4n})
    if (include) await record(action,account,hash)
    else if ((await reader.waitForTransactionReceipt({hash})).status!=='success') throw Error(action+' reverted')
  }
  await tokenWrite('Configure synthetic fork USDC minter',minter,'configureMinter',[operator,salePrice],false)
  await tokenWrite('Fund synthetic fork buyer',operator,'mint',[buyer,salePrice],false)
  const tokenBalance = (account)=>reader.readContract({...usdc,functionName:'balanceOf',args:[account]})
  const [sellerBefore,operatorBefore,buyerBefore]=await Promise.all([tokenBalance(seller),tokenBalance(operator),tokenBalance(buyer)])
  await write('Holder offers three remaining days',seller,'createOffer',[1n,3,salePrice,deadline,buyer])
  try {
    await reader.simulateContract({address:ledger,abi,account:operator,functionName:'acceptOffer',args:[1n,salePrice]})
    throw Error('Restricted offer accepted by wrong wallet')
  } catch (error) { if (!String(error).includes('Unauthorized')) throw error }
  await tokenWrite('Recipient grants exact USDC allowance',buyer,'approve',[ledger,salePrice],true)
  await write('Recipient buys the three days',buyer,'acceptOffer',[1n,salePrice])
  const [sellerAfter,operatorAfter,buyerAfter,soldLot]=await Promise.all([tokenBalance(seller),tokenBalance(operator),tokenBalance(buyer),read('lots',[3n])])
  const fee = salePrice/10n
  if (sellerAfter-sellerBefore!==salePrice-fee || operatorAfter-operatorBefore!==fee || buyerBefore-buyerAfter!==salePrice
    || soldLot[0].toLowerCase()!==buyer || soldLot[3]!==1n || soldLot[5]!==3) throw Error('Fork sale settlement mismatch')
  function eventId(receipt, name, field) {
    for (const log of receipt.logs) {
      if (log.address.toLowerCase() !== ledger.toLowerCase()) continue
      const decoded = decodeEventLog({abi,data:log.data,topics:log.topics})
      if (decoded.eventName === name) return decoded.args[field]
    }
    throw Error('Missing '+name+' receipt event')
  }
  const denials = [{label:'Restricted buyer enforced',errorName:'Unauthorized',execution:'read-only fork simulation'}]
  async function deny(label, account, functionName, args, errorName) {
    try { await reader.simulateContract({address:ledger,abi,account,functionName,args}) }
    catch (error) {
      if (!String(error).includes(errorName)) throw error
      denials.push({label,errorName,execution:'read-only fork simulation'})
      return
    }
    throw Error(label+' unexpectedly passed')
  }
  // The sale already consumed the second permitted move. A request greater than the buyer's
  // direct-transfer balance was also denied before the sale above.
  denials.push({label:'Insufficient balance with a remaining transfer',errorName:'PolicyDenied',execution:'read-only fork simulation'})
  await deny('Root transfer budget spent',buyer,'transfer',[3n,seller,1],'PolicyDenied')
  const soldRequest = eventId(await write('Buyer requests redemption of a purchased day',buyer,'requestRedemption',[3n,1,deadline]),'RedemptionRequested','requestId')
  await write('Merchant redeems purchased day',operator,'redeem',[soldRequest])
  await deny('Purchased redemption replay',operator,'redeem',[soldRequest],'Invalid')
  const purchasedAfter = await read('lots',[3n])
  const rootAfter = await read('roots',[1n])
  if (purchasedAfter[5]!==2 || rootAfter[0]!==6 || rootAfter[1]!==2 || (await read('lots',[1n]))[5]!==0) throw Error('Purchased lot accounting mismatch')
  const saleRows = rows.splice(baseRows)
  const giftPackage = eventId(await write('Create five-day transfer-only package',operator,'createPackage',[
    {service:1n,expiry,units:5,maxPerTransfer:2,feeBps:0,transferLimit:1,transferable:true,resale:false},
  ]),'PackageCreated','packageId')
  const giftRoot = eventId(await write('Issue five days to original holder',operator,'issue',[giftPackage,seller]),'Issued','lotId')
  await deny('Per-transfer cap exceeded with enough balance',seller,'transfer',[giftRoot,buyer,3],'PolicyDenied')
  await deny('Zero quantity',seller,'transfer',[giftRoot,buyer,0],'PolicyDenied')
  const giftChild = eventId(await write('Gift two days without payment',seller,'transfer',[giftRoot,buyer,2]),'Moved','destination')
  const [giftParentBefore, giftChildBefore, giftTerms] = await Promise.all([
    read('lots',[giftRoot]),read('lots',[giftChild]),read('packages',[giftPackage]),
  ])
  if (giftParentBefore[5]!==3 || giftChildBefore[5]!==2 || giftChildBefore[1]!==giftPackage || giftChildBefore[2]!==giftRoot || giftTerms[1]!==expiry) {
    throw Error('Gift split or inherited policy mismatch')
  }
  const giftRequest = eventId(await write('Recipient requests gift redemption',buyer,'requestRedemption',[giftChild,1,deadline]),'RedemptionRequested','requestId')
  await write('Merchant redeems one gifted day',operator,'redeem',[giftRequest])
  const [giftState,giftChildAfter] = await Promise.all([read('roots',[giftRoot]),read('lots',[giftChild])])
  if (giftState[0]!==1 || giftState[1]!==1 || giftChildAfter[5]!==1 || giftParentBefore[5]+giftChildAfter[5]+giftState[0]!==5) {
    throw Error('Gift conservation mismatch')
  }
  // Move the clock only on the loopback fork; expiry on mainnet requires the real deadline.
  await testClient.setNextBlockTimestamp({timestamp:expiry+1n})
  await testClient.mine({blocks:1})
  await deny('Expired entitlement cannot move',buyer,'transfer',[giftChild,seller,1],'Expired')
  const giftRows = rows.splice(baseRows)

  const saleGas = saleRows.reduce((total,row)=>total+BigInt(row.gasUsed),0n)
  const saleOracleFees=saleRows.reduce((total,row)=>total+BigInt(row.l1FeeWei || 0),0n)
  const totals = rows.reduce((total,row)=>total+BigInt(row.gasUsed),0n)
  const l1 = rows.reduce((total,row)=>total+BigInt(row.l1FeeWei || 0),0n)
  console.log(JSON.stringify({transactionCount:rows.length+saleRows.length+giftRows.length,denials,verification:'Local fork transactions only',block,circuitId:String(circuitId),forkLedger:ledger,
    chainId:196,liveGasPriceWei:String(liveGasPrice),rows,finalState:{sourceDays:3,recipientDays:2,redeemedDays:5,transfers:1},
    gasUsed:String(totals),gasAtReadPriceOkb:formatEther(totals*liveGasPrice),oracleCode:hasOracle,quotedOracleFeesOkb:formatEther(l1),
    oracleQuotesComplete:rows.every(row=>row.l1FeeWei!==null),
    gift:{original:5,senderAfter:3,recipientBeforeRedemption:2,recipientAfter:1,redeemed:1,rows:giftRows},
    optionalSale:{purchasedDaysAfterRedemption:2,quoteUsdc:'0.45',sellerUsdc:'0.405',merchantUsdc:'0.045',units:3,
      gasUsed:String(saleGas),gasAtReadPriceOkb:formatEther(saleGas*liveGasPrice),quotedOracleFeesOkb:formatEther(saleOracleFees),rows:saleRows}},null,2))
} finally {
  if (fork.pid) {
    try { process.kill(-fork.pid,'SIGTERM') } catch (error) { if (error.code!=='ESRCH') throw error }
  }
}
