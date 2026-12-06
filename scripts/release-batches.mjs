import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {decodeEventLog,encodeDeployData,encodeFunctionData,formatUnits,keccak256,parseAbi,zeroAddress} from 'viem'
import {netlist,netlistHash} from './policy-netlist.mjs'

export const processor='0x7335a50819d44402e3D5E00239bBB80A13E7308F'
export const transistors='0xe45D5a9B01582204f597eB0BE44d6e0a335CA6db'
export const nativeUsdc='0xB6CEceAB302E2E4948951eE7843FC24E92933061'
export const circuitAbi=parseAbi([
  'function tapeout(bytes,uint32,uint32) payable returns (uint256)',
  'function TAPEOUT_FEE() view returns (uint256)',
  'function circuitInfo(uint256) view returns (uint32,uint32,uint32,uint32)',
  'function netlist(uint256) view returns (bytes)',
  'function eval(uint256,bytes) view returns (bytes)',
  'event Transfer(address indexed from,address indexed to,uint256 indexed tokenId)',
])
const adapterAbi=parseAbi(['function circuitId() view returns(uint256)','function processor() view returns(address)',
  'function NETLIST_HASH() view returns(bytes32)','function allows(uint16,uint16,uint8,uint8,uint16,bool) view returns(bool)'])
const tokenAbi=parseAbi(['function approve(address,uint256) returns(bool)','function allowance(address,address) view returns(uint256)',
  'function balanceOf(address) view returns(uint256)'])
const balanceAbi=parseAbi(['function balanceOf(address,uint256) view returns(uint256)'])
const pins=JSON.parse(readFileSync('evidence/tapeout/xlayer-cerebr-1.json'))
const {abi,bytecode}=JSON.parse(readFileSync('out/LastDrop.sol/LastDrop.json'))
const same=(a,b)=>a.toLowerCase()===b.toLowerCase()
const encode=(definition,functionName,args)=>encodeFunctionData({abi:definition,functionName,args})
const call=(address,definition,functionName,args,blockNumber)=>({address,abi:definition,functionName,args,blockNumber})
const salePrice=450000n

function event(receipt,address,definition,name) {
  for(const log of receipt.logs) {
    if(!same(log.address,address)) continue
    try {
      const decoded=decodeEventLog({abi:definition,data:log.data,topics:log.topics})
      if(decoded.eventName===name) return decoded.args
    } catch { /* Another event from the same contract. */ }
  }
  throw Error('Missing '+name+' in '+receipt.transactionHash)
}

async function pinnedProcessor(client) {
  const [chainId,code,implementation,transistorAddress,member]=await Promise.all([
    client.getChainId(),client.getCode({address:processor}),
    client.readContract(call(pins.beacon,parseAbi(['function implementation() view returns(address)']),'implementation',[])),
    client.readContract(call(processor,parseAbi(['function transistors() view returns(address)']),'transistors',[])),
    client.readContract(call(pins.factory,parseAbi(['function isCPU(address) view returns(bool)']),'isCPU',[processor])),
  ])
  if(chainId!==196 || !member || !code || keccak256(code)!==pins.processorCodeHash ||
     !same(implementation,pins.implementation) || !same(transistorAddress,transistors)) throw Error('The approved processor pins changed.')
  const implementationCode=await client.getCode({address:implementation})
  if(!implementationCode || keccak256(implementationCode)!==pins.implementationCodeHash) throw Error('The circuit implementation changed.')
}

export async function verifyCircuit(client,id,blockNumber) {
  await pinnedProcessor(client)
  const read=(fn,args)=>client.readContract(call(processor,circuitAbi,fn,args,blockNumber))
  const [info,bytes,allow,deny]=await Promise.all([
    read('circuitInfo',[id]),read('netlist',[id]),read('eval',[id,'0x030006000002060001']),read('eval',[id,'0x070006000002060001']),
  ])
  if(info.join(',')!=='65,1,0,495' || keccak256(bytes)!==netlistHash || allow!=='0x01' || deny!=='0x00') {
    throw Error('Circuit identity or allow/deny vectors differ from the verified release.')
  }
}

export async function registerBatch(engine,operator,directory) {
  const {step,primary,others}=engine
  const value=1300000000000000n
  for(const client of [primary,...others]) {
    await pinnedProcessor(client)
    const fee=await client.readContract(call(processor,circuitAbi,'TAPEOUT_FEE',[]))
    if(fee!==value) throw Error('Registration fee changed.')
    if(!existsSync(join(directory,'register.json')) &&
       await client.readContract(call(transistors,balanceAbi,'balanceOf',[operator,0n]))!==495n) throw Error('Expected 495 NAND before registration.')
  }
  const receipt=await step('register','operator',{to:processor,data:encode(circuitAbi,'tapeout',[netlist,65,1]),value},1800000n)
  const {from,to,tokenId}=event(receipt,processor,circuitAbi,'Transfer')
  if(from!==zeroAddress || !same(to,operator)) throw Error('Circuit NFT mint does not match the deployer.')
  for(const client of [primary,...others]) {
    await verifyCircuit(client,tokenId,receipt.blockNumber)
    if(await client.readContract(call(transistors,balanceAbi,'balanceOf',[operator,0n],receipt.blockNumber))!==0n) throw Error('NAND burn did not match registration.')
  }
  return {receipt,circuitId:String(tokenId),processor,netlistHash,allow:'0x01',deny:'0x00'}
}

export async function verifyLedger(client,ledger,id,blockNumber) {
  const read=(fn,args=[])=>client.readContract(call(ledger,abi,fn,args,blockNumber))
  const [adapter,payment]=await Promise.all([read('policyEngine'),read('paymentAsset')])
  if(!same(payment,nativeUsdc)) throw Error('Ledger payment asset mismatch.')
  const check=(fn,args=[])=>client.readContract(call(adapter,adapterAbi,fn,args,blockNumber))
  const [circuitId,usedProcessor,hash,allow,deny]=await Promise.all([
    check('circuitId'),check('processor'),check('NETLIST_HASH'),
    check('allows',[3,6,0,2,6,true]),check('allows',[7,6,0,2,6,true]),
  ])
  if(circuitId!==id || !same(usedProcessor,processor) || hash!==netlistHash || !allow || deny) throw Error('Policy adapter verification failed.')
  return adapter
}

export async function deployBatch(engine,registration) {
  const {step,primary,others}=engine
  const id=BigInt(registration.circuitId)
  for(const client of [primary,...others]) await verifyCircuit(client,id)
  const receipt=await step('deploy','operator',{data:encodeDeployData({abi,bytecode:bytecode.object,args:[processor,id]})},3300000n)
  if(!receipt.contractAddress) throw Error('Ledger creation receipt has no contract address.')
  const adapters=await Promise.all([primary,...others].map(client=>verifyLedger(client,receipt.contractAddress,id,receipt.blockNumber)))
  if(adapters.some(adapter=>!same(adapter,adapters[0]))) throw Error('Policy adapter address disagreement.')
  return {receipt,ledger:receipt.contractAddress,policyAdapter:adapters[0],circuitId:String(id),deploymentBlock:String(receipt.blockNumber)}
}

export async function journeysBatch(engine,deployment,wallets,directory) {
  const {step,primary,others}=engine
  const {operator,holder,recipient}=wallets
  const ledger=deployment.ledger
  for(const client of [primary,...others]) await verifyLedger(client,ledger,BigInt(deployment.circuitId))
  const clockPath=join(directory,'deadlines.json')
  if(!existsSync(clockPath)) {
    const {timestamp}=await primary.getBlock()
    writeFileSync(clockPath,JSON.stringify({expiry:String(timestamp+259200n),deadline:String(timestamp+3600n)})+'\n',{flag:'wx',mode:0o600})
  }
  const clock=JSON.parse(readFileSync(clockPath,'utf8'))
  const expiry=BigInt(clock.expiry), deadline=BigInt(clock.deadline)
  const pay=(who,blockNumber)=>primary.readContract(call(nativeUsdc,tokenAbi,'balanceOf',[who],blockNumber))
  const tokenStatePath=join(directory,'payment-before.json')
  if(!existsSync(tokenStatePath)) {
    const head=await primary.getBlockNumber({cacheTime:0})
    const starting=await Promise.all([operator,holder,recipient].map(actor=>pay(actor,head)))
    if(starting[2]<salePrice) throw Error('Buyer lacks 0.45 native USDC.')
    if(await primary.readContract(call(nativeUsdc,tokenAbi,'allowance',[recipient,ledger],head))!==0n) throw Error('Unexpected starting USDC allowance.')
    writeFileSync(tokenStatePath,JSON.stringify(starting.map(String))+'\n',{flag:'wx',mode:0o600})
  }
  const recorded=JSON.parse(readFileSync(tokenStatePath,'utf8')).map(BigInt)
  const caseHashes={recovery:[],gift:[],protection:[]}
  async function action(section,key,role,name,args,expected) {
    const receipt=await step(key,role,{to:ledger,data:encode(abi,name,args)})
    caseHashes[section].push(receipt.transactionHash)
    return {receipt,args:event(receipt,ledger,abi,expected)}
  }
  const recover=(...args)=>action('recovery',...args)
  const gift=(...args)=>action('gift',...args)
  const read=(fn,args,blockNumber)=>primary.readContract(call(ledger,abi,fn,args,blockNumber))
  const denied=[]
  async function deny(label,role,fn,args,expected) {
    try {await primary.simulateContract({address:ledger,abi,account:wallets[role],functionName:fn,args})}
    catch(error) {
      if(!String(error).includes(expected)) throw Error('Unexpected policy check result for '+label)
      denied.push({label,error:expected,execution:'read-only'})
      return
    }
    throw Error('Policy unexpectedly allowed '+label)
  }
  await recover('merchant','operator','registerMerchant',['LastDrop controlled demo'],'MerchantRegistered')
  const service=(await recover('service','operator','createService',['Coworking day pass'],'ServiceCreated')).args.serviceId
  const pkg=(await recover('package-10','operator','createPackage',[{service,expiry,units:10,maxPerTransfer:6,feeBps:1000,transferLimit:2,
    transferable:true,resale:true}],'PackageCreated')).args.packageId
  const parent=(await recover('issue-10','operator','issue',[pkg,holder],'Issued')).args.lotId
  const redeemed=(await recover('request-4','holder','requestRedemption',[parent,4,deadline],'RedemptionRequested')).args.requestId
  await recover('redeem-4','operator','redeem',[redeemed],'Redeemed')
  const direct=(await recover('transfer-3','holder','transfer',[parent,recipient,3],'Moved')).args.destination
  const directRequest=(await recover('request-direct','recipient','requestRedemption',[direct,1,deadline],'RedemptionRequested')).args.requestId
  await recover('redeem-direct','operator','redeem',[directRequest],'Redeemed')
  if(!existsSync(join(directory,'accept.json'))) await deny('Insufficient balance','holder','transfer',[parent,recipient,4],'PolicyDenied')
  const offer=(await recover('offer','holder','createOffer',[parent,3,salePrice,deadline,recipient],'OfferCreated')).args.offerId
  if(!existsSync(join(directory,'accept.json'))) await deny('Restricted buyer','operator','acceptOffer',[offer,salePrice],'Unauthorized')
  await step('approve','recipient',{to:nativeUsdc,data:encode(tokenAbi,'approve',[ledger,salePrice])})
  if(!existsSync(join(directory,'accept.json')) &&
     await primary.readContract(call(nativeUsdc,tokenAbi,'allowance',[recipient,ledger]))!==salePrice) throw Error('Exact USDC allowance not found.')
  const settlement=await recover('accept','recipient','acceptOffer',[offer,salePrice],'Sold')
  const sold=settlement.args
  if(sold.price!==salePrice || sold.merchantFee!==45000n || !same(sold.buyer,recipient) ||
     event(settlement.receipt,ledger,abi,'Moved').units!==3) throw Error('Unexpected sale receipt.')
  const paid=await Promise.all([operator,holder,recipient].map(actor=>pay(actor,settlement.receipt.blockNumber)))
  if(paid[0]-recorded[0]!==45000n || paid[1]-recorded[1]!==405000n || recorded[2]-paid[2]!==salePrice ||
     await primary.readContract(call(nativeUsdc,tokenAbi,'allowance',[recipient,ledger],settlement.receipt.blockNumber))!==0n) {
    throw Error('USDC settlement balances or allowance do not reconcile.')
  }
  await deny('Transfer budget exhausted','recipient','transfer',[sold.lotId,holder,1],'PolicyDenied')
  const purchased=(await recover('request-purchased','recipient','requestRedemption',[sold.lotId,1,deadline],'RedemptionRequested')).args.requestId
  await recover('redeem-purchased','operator','redeem',[purchased],'Redeemed')
  await deny('Double redemption','operator','redeem',[purchased],'Invalid')
  const giftPkg=(await gift('package-5','operator','createPackage',[{service,expiry,units:5,maxPerTransfer:2,feeBps:0,transferLimit:1,
    transferable:true,resale:false}],'PackageCreated')).args.packageId
  const giftParent=(await gift('issue-5','operator','issue',[giftPkg,holder],'Issued')).args.lotId
  if(!existsSync(join(directory,'gift-2.json'))) {
    await deny('Transfer cap','holder','transfer',[giftParent,recipient,3],'PolicyDenied')
    await deny('Zero quantity','holder','transfer',[giftParent,recipient,0],'PolicyDenied')
  }
  const giftMove=await gift('gift-2','holder','transfer',[giftParent,recipient,2],'Moved')
  const giftChild=giftMove.args.destination
  const [beforeParent,beforeChild]=await Promise.all([
    read('lots',[giftParent],giftMove.receipt.blockNumber),read('lots',[giftChild],giftMove.receipt.blockNumber),
  ])
  if(beforeParent[5]!==3 || beforeChild[5]!==2) throw Error('Gift split balances differ.')
  const request=(await gift('request-gift','recipient','requestRedemption',[giftChild,1,deadline],'RedemptionRequested')).args.requestId
  const last=(await gift('redeem-gift','operator','redeem',[request],'Redeemed')).receipt
  const blockNumber=last.blockNumber
  for(const [root,packageId,children,expected] of [[parent,pkg,[direct,sold.lotId],[10,6,0,2,2]],[giftParent,giftPkg,[giftChild],[5,1,3,1]]]) {
    const [rootState,terms,...lots]=await Promise.all([read('roots',[root],blockNumber),read('packages',[packageId],blockNumber),
      ...[root,...children].map(id=>read('lots',[id],blockNumber))])
    const amounts=lots.map(lot=>lot[5])
    if(terms[1]!==expiry || terms[2]!==expected[0] || rootState[0]!==expected[1] || amounts.join(',')!==expected.slice(2).join(',') ||
       amounts.reduce((a,b)=>a+b,rootState[0])!==terms[2] || lots.some(lot=>lot[1]!==packageId || lot[2]!==root)) throw Error('Expiry, policy inheritance or conservation mismatch.')
  }
  caseHashes.protection=[settlement.receipt.transactionHash,giftMove.receipt.transactionHash]
  return {cases:{recovery:{rootId:String(parent),transactions:caseHashes.recovery},gift:{rootId:String(giftParent),transactions:caseHashes.gift},
    protection:{transactions:caseHashes.protection}},policyChecks:denied,expiry:String(expiry),lastBlock:String(blockNumber),
    settlement:{buyer:formatUnits(salePrice,6),holder:'0.405',merchant:'0.045',token:nativeUsdc}}
}
