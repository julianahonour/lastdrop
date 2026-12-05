import { createPublicClient, encodeFunctionData, formatEther, http, keccak256, parseAbi } from 'viem'
import { netlist, gateCount, inputCount, netlistHash } from './policy-netlist.mjs'
import { readFileSync } from 'node:fs'
const pin = JSON.parse(readFileSync('evidence/tapeout/xlayer-cerebr-1.json'))
const processor = process.env.LASTDROP_PROCESSOR || '0xA93E807fAB41431827EBBa57443Fb687a95E2AA3'
const payment = '0xB6CEceAB302E2E4948951eE7843FC24E92933061'
const rpc = process.env.XLAYER_RPC || 'https://rpc.xlayer.tech'
const client = createPublicClient({transport:http(rpc)})
if (await client.getChainId() !== 196) throw Error('Expected X Layer')
const blockNumber = await client.getBlockNumber()
const processorAbi = parseAbi(['function transistors() view returns (address)','function TAPEOUT_FEE() view returns (uint256)',
  'function tapeout(bytes,uint32,uint32) payable returns(uint256)', 'function TREASURY() view returns(address)'])
const transistorAbi = parseAbi(['function mintPrice() view returns (uint256)','function protocolFee() view returns (uint256)',
  'function supplyCap() view returns (uint256)','function minted() view returns (uint256)','function mint(uint256,uint256) payable', 'function protocolWallet() view returns(address)', 'function creator() view returns(address)', 'function cpuName() view returns(string)'])
const read = (address, abi, functionName, args=[]) => client.readContract({address,abi,functionName,args,blockNumber})
const [transistors, registerValue, processorCode, supported, implementation, decimals, gasPrice] = await Promise.all([
  read(processor,processorAbi,'transistors'),read(processor,processorAbi,'TAPEOUT_FEE'),
  client.getCode({address:processor,blockNumber}),read(pin.factory,parseAbi(['function isCPU(address) view returns(bool)']),'isCPU',[processor]),
  read(pin.beacon,parseAbi(['function implementation() view returns(address)']),'implementation'),
  read(payment,parseAbi(['function decimals() view returns(uint8)']),'decimals'),client.getGasPrice(),
])
const implementationCode = await client.getCode({address:implementation,blockNumber})
if (!supported || decimals !== 6 || keccak256(processorCode) !== pin.processorCodeHash
  || implementation.toLowerCase() !== pin.implementation.toLowerCase()
  || keccak256(implementationCode) !== pin.implementationCodeHash) throw Error('Live deployments do not match policy pins')
const [mintPrice, protocolFee, cap, minted, protocolWallet, creator, processorName, treasury] = await Promise.all([
  ...['mintPrice','protocolFee','supplyCap','minted','protocolWallet','creator','cpuName'].map(name=>read(transistors,transistorAbi,name)),
  read(processor,processorAbi,'TREASURY')
])
const factoryProtocolWallet = await read(pin.factory,parseAbi(['function protocolWallet() view returns(address)']),'protocolWallet')
const getHash = async (address) => {
  const code = await client.getCode({address,blockNumber})
  return code?.length > 2 ? keccak256(code) : null
}
const destinations = {creator, protocolWallet, treasury, factoryProtocolWallet,
  treasuryCodeHash:await getHash(treasury), protocolWalletCodeHash:await getHash(protocolWallet)}
if (treasury.toLowerCase() !== '0xebecedea36e598b64e17f8d519eb77441c539f76'
  || protocolWallet.toLowerCase() !== '0x571d447f4f24688ec35ccf07f1d6993655f6af15') throw Error('Fee destinations need review: '+JSON.stringify(destinations))
if (cap - minted < BigInt(gateCount)) throw Error('Processor supply is insufficient')
const mintValue = mintPrice * BigInt(gateCount) + protocolFee
console.log(JSON.stringify({chainId:196,blockNumber:String(blockNumber),processor,processorName,transistors,payment,netlistHash,gasPriceWei:String(gasPrice),
  destinations, unitPriceWei:String(mintPrice), creatorAccrualWei:String(mintPrice*BigInt(gateCount)), mintProtocolFeeWei:String(protocolFee),
  remainingSupply:String(cap-minted),
  protocolTotalOkb:formatEther(mintValue+registerValue),
  calls:[
    {action:'Mint 495 NAND',to:transistors,valueWei:String(mintValue),data:encodeFunctionData({abi:transistorAbi,functionName:'mint',args:[0n,BigInt(gateCount)]})},
    {action:'Register LastDrop netlist',to:processor,valueWei:String(registerValue),data:encodeFunctionData({abi:processorAbi,functionName:'tapeout',args:[netlist,inputCount,1]})},
  ]},null,2))
