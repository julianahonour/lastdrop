import { readFileSync, existsSync } from 'node:fs'
import { createPublicClient, encodeDeployData, encodeFunctionData, formatEther, formatUnits, getAddress, http, keccak256, parseAbi, parseEther } from 'viem'

const quote = JSON.parse(readFileSync('evidence/tapeout/mainnet-selected-quote.json'))
const rehearsal = JSON.parse(readFileSync('evidence/tapeout/fork-expanded-receipts.json'))
const {abi, bytecode} = JSON.parse(readFileSync('out/LastDrop.sol/LastDrop.json'))
const deployment = '0x2dFA9a152F2C9441e96Ed5307733F717E3165426'
const readAddress = (role) => {
  const path = 'keystores/lastdrop-'+role+'.address'
  return existsSync(path) ? getAddress(readFileSync(path,'utf8').trim()) : null
}
const wallets = {operator:deployment,holder:readAddress('holder'),recipient:readAddress('buyer')}
if (readAddress('mainnet') !== deployment || quote.chainId !== 196) throw Error('Unexpected deployment wallet or network')
const known = Object.values(wallets).filter(Boolean)
if (new Set(known).size !== known.length) throw Error('Release needs distinct controlled wallets')
const client=createPublicClient({transport:http(process.env.XLAYER_RPC||'https://rpc.xlayer.tech',{timeout:15000})})
const token = parseAbi(['function decimals() view returns(uint8)','function balanceOf(address) view returns(uint256)','function approve(address,uint256) returns(bool)'])
const [chainId, gasPrice, block, decimals] = await Promise.all([
  client.getChainId(),client.getGasPrice(),client.getBlock(),client.readContract({address:quote.payment,abi:token,functionName:'decimals'}),
])
if(chainId!==196 || decimals!==6) throw Error('Unexpected network or payment asset')
if(rehearsal.transactionCount!==22 || rehearsal.rows.length!==12 || rehearsal.optionalSale.rows.length!==5 || rehearsal.gift.rows.length!==5) throw Error('Expected expanded release rehearsal')
const allocation={operator:'0.00220',holder:'0.00016',recipient:'0.00014'}
const value=quote.calls.reduce((sum,row)=>sum+BigInt(row.valueWei),0n)
const planGas=[...rehearsal.rows,...rehearsal.optionalSale.rows,...rehearsal.gift.rows]
if (planGas.some(row=>row.l1FeeWei===null)) throw Error('L1 fee quotes are incomplete')
const l1Fees = (rows)=>rows.reduce((total,row)=>total+BigInt(row.l1FeeWei),0n)
const funding={}
for (const [role,address] of Object.entries(wallets)) {
  const roleRows=planGas.filter(row=>row.signingRole===role)
  const gas=roleRows.reduce((sum,row)=>sum+BigInt(row.gasUsed),0n)
  const spent=gas*gasPrice+l1Fees(roleRows)+(role==='operator'?value:0n)
  funding[role]={address,gasUnits:gas.toString(),estimatedOkb:formatEther(spent),targetOkb:allocation[role],
    withinEnvelope:spent<=parseEther(allocation[role]),targetUsdc:role==='recipient'?'0.45':'0'}
  if (address) {
    const [balance,usdc,nonce,code]=await Promise.all([client.getBalance({address}),client.readContract({
      address:quote.payment,abi:token,functionName:'balanceOf',args:[address]}),client.getTransactionCount({address}),client.getCode({address})])
    if(code?.length>2) throw Error('Controlled signer has account code.')
    funding[role].currentOkb=formatEther(balance)
    funding[role].currentUsdc=formatUnits(usdc,6)
    funding[role].nonce=nonce
  }
}
const primary = quote.calls.map(call=>({...call,signer:'operator',from:deployment,chainId}))
try {
  const m=primary[0]
  const estimate=await client.estimateGas({account:deployment,to:m.to,data:m.data,value:BigInt(m.valueWei),
    stateOverride:[{address:deployment,balance:parseEther('1')}]})
  m.exactSenderMintGasEstimate=String(estimate)
} catch {
  primary[0].exactSenderMintGasEstimate=null
}
const ref = (key)=>({receiptReference:key})
const holder = wallets.holder ?? ref('confirmed holder public address')
const buyer = wallets.recipient ?? ref('confirmed buyer public address')
const ledger = ref('deployment receipt.contractAddress')
const expiry = ref('package transaction preparation block.timestamp + 259200')
const deadline = ref('request or offer preparation block.timestamp + 3600, capped at original expiry')
const scope = (signer,fn,args)=>({to:ledger,signer,chainId,valueWei:'0',functionName:fn,args})
function encode(exampleAbi,functionName,args) {
  return encodeFunctionData({abi:exampleAbi,functionName,args})
}
const transactions = [
  ...primary,
  {action:'Deploy immutable ledger and policy adapter',signer:'operator',chainId,valueWei:'0',
    constructor:['address processor','uint256 circuitId'],args:[quote.processor,ref('TapedOut.circuitId from accepted registration receipt')],creationBytecodeHash:keccak256(bytecode.object),
    rehearsalExampleCalldataHash:keccak256(encodeDeployData({abi,bytecode:bytecode.object,args:[quote.processor,BigInt(rehearsal.circuitId)]}))},
  {...scope('operator','registerMerchant',['LastDrop controlled demo']),data:encode(abi,'registerMerchant',['LastDrop controlled demo'])},
  {...scope('operator','createService',['Coworking day pass']),data:encode(abi,'createService',['Coworking day pass'])},
  scope('operator','createPackage',[{service:ref('ServiceCreated.serviceId'),expiry,units:10,maxPerTransfer:6,feeBps:1000,transferLimit:2,transferable:true,resale:true}]),
  scope('operator','issue',[ref('PackageCreated.packageId'),holder]),
  scope('holder','requestRedemption',[ref('Issued.lotId'),4,deadline]),
  scope('operator','redeem',[ref('holder RedemptionRequested.requestId')]),
  scope('holder','transfer',[ref('Issued.lotId'),buyer,3]),
  scope('recipient','requestRedemption',[ref('Moved.destination from direct transfer'),1,deadline]),
  scope('operator','redeem',[ref('buyer RedemptionRequested.requestId')]),
  scope('holder','createOffer',[ref('Issued.lotId'),3,'450000',deadline,buyer]),
  {to:quote.payment,signer:'recipient',chainId,valueWei:'0',functionName:'approve',args:[ledger,'450000']},
  scope('recipient','acceptOffer',[ref('OfferCreated.offerId'),'450000']),
  scope('recipient','requestRedemption',[ref('Sold.lotId from resale receipt'),1,deadline]),
  scope('operator','redeem',[ref('purchased-day RedemptionRequested.requestId')]),
  scope('operator','createPackage',[{service:ref('ServiceCreated.serviceId'),expiry,units:5,maxPerTransfer:2,feeBps:0,transferLimit:1,transferable:true,resale:false}]),
  scope('operator','issue',[ref('five-day PackageCreated.packageId'),holder]),
  scope('holder','transfer',[ref('five-day Issued.lotId'),buyer,2]),
  scope('recipient','requestRedemption',[ref('two-day gift Moved.destination'),1,deadline]),
  scope('operator','redeem',[ref('gift RedemptionRequested.requestId')]),
]
if(transactions.length!==planGas.length) throw Error('Rehearsal does not match release transaction count')
const totalGas=planGas.reduce((sum,row)=>sum+BigInt(row.gasUsed),0n)
console.log(JSON.stringify({status:'Unsigned preparation only. No broadcast.',chainId,block:String(block.number),
  quoteBlock:quote.blockNumber,gasPriceWei:String(gasPrice),nativeUsdc:quote.payment,
  expectedDistributionUsdc:{recipientPays:'0.45',holderReceives:'0.405',merchantReceives:'0.045'},funding,
  transactionCount:transactions.length,totalGasUnits:String(totalGas),estimatedTotalOkb:formatEther(totalGas*gasPrice+value+l1Fees(planGas)),targetTotalOkb:'0.00250',targetBuyerUsdc:'0.45',
  receiptResolution:'Resolve references from successful mainnet receipts and authenticated state, then ABI-encode and simulate each transaction with the actual wallet before requesting broadcast approval.',
  verificationReads:['Verify TapeOut netlist, dimensions and allow/deny vectors before deploying',
    'Check three days each after the split and unchanged expiry','Confirm seller and merchant native USDC balance deltas and buyer allowance after sale',
    'Before sale or gift, simulate a wrong buyer, overdraw and cap rejection. After transfers or redemptions, simulate exhausted budget and consumed request replay. Check expiration against real expired state when available. No invalid action will be broadcast.'],
  transactions},null,2))
