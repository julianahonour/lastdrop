import { createPublicClient, formatEther, http, parseAbi, zeroAddress } from 'viem'
import { inputCount, gateCount, netlistHash } from './policy-netlist.mjs'
const client = createPublicClient({transport:http(process.env.XLAYER_RPC || 'https://rpc.xlayer.tech')})
const factory = '0x1f09DAeFA827f02CBb40967cc91b259763760761'
const multicallAddress = '0xcA11bde05977b3631167028862bE2a173976CA11'
const blockNumber = BigInt(process.env.XLAYER_BLOCK || '77680227')
const factoryAbi = parseAbi(['function cpuCount() view returns(uint256)','function cpuAt(uint256) view returns(address)'])
const processorAbi = parseAbi(['function transistors() view returns(address)','function nextId() view returns(uint256)',
  'function circuitInfo(uint256) view returns(uint32,uint32,uint32,uint32)','function TAPEOUT_FEE() view returns(uint256)'])
const transistorAbi = parseAbi(['function minted() view returns(uint256)','function supplyCap() view returns(uint256)',
  'function mintPrice() view returns(uint256)','function protocolFee() view returns(uint256)'])
if (await client.getChainId() !== 196) throw Error('Expected X Layer')
async function batch(contracts) {
  const out=[]
  for (let i=0;i<contracts.length;i+=80) {
    const result=await client.multicall({contracts:contracts.slice(i,i+80),blockNumber,multicallAddress})
    out.push(...result.map(entry=>entry.status==='success'?entry.result:null))
  }
  return out
}
const count=await client.readContract({address:factory,abi:factoryAbi,functionName:'cpuCount',blockNumber})
const processors=(await batch(Array.from({length:Number(count)},(_,i)=>({address:factory,abi:factoryAbi,functionName:'cpuAt',args:[BigInt(i)]}))))
  .map((processor,index)=>({processor,index})).filter(item=>item.processor && item.processor!==zeroAddress)
const processorRows=await batch(processors.flatMap(({processor})=>['transistors','nextId','TAPEOUT_FEE']
  .map(functionName=>({address:processor,abi:processorAbi,functionName}))))
const transistorRows=await batch(processors.flatMap(({processor},i)=>{
  const address=processorRows[i*3] || processor
  return ['minted','supplyCap','mintPrice','protocolFee'].map(functionName=>({address,abi:transistorAbi,functionName}))
}))
const offers=processors.flatMap((item,i)=>{
  const [transistors,nextId,registerFee]=processorRows.slice(i*3,i*3+3)
  const [minted,cap,unitPrice,flatFee]=transistorRows.slice(i*4,i*4+4)
  if (!transistors || [registerFee,minted,cap,unitPrice,flatFee].some(value=>value===null) || cap-minted<BigInt(gateCount)) return []
  const mint=unitPrice*BigInt(gateCount)+flatFee
  return [{...item,transistors,nextId:nextId===null?null:String(nextId),mintValue:String(mint),registerValue:String(registerFee),total:mint+registerFee}]
}).sort((a,b)=>a.total<b.total?-1:a.total>b.total?1:0)
const references=[
  {title:'Cerebr AND',address:'0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF',id:1n},
  {title:'Tape Pool loan policy',address:'0xdc76f123838b5398A173D215a2c8338Ad189C9a8',id:1n},
]
const shapes=await batch(references.map(({address,id})=>({address,abi:processorAbi,functionName:'circuitInfo',args:[id]})))
console.log(JSON.stringify({blockNumber:String(blockNumber),netlistHash,inputCount,gateCount,registeredProcessors:String(count),
  decodedProcessors:processors.length,candidatesWithHeadroom:offers.length,lowestPublishedPrices:offers.slice(0,18)
    .map(({total,...entry})=>({...entry,totalOkb:formatEther(total)})),
  lowestLegacyPrices:offers.filter(entry=>BigInt(entry.mintValue)>=660000000000000n && entry.index<418).slice(0,24)
    .map(({total,...entry})=>({...entry,totalOkb:formatEther(total)})),
  references:references.map(({id,...ref},i)=>({...ref,id:String(id),shape:shapes[i]}))},null,2))
