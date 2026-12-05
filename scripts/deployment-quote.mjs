import { createPublicClient, encodeFunctionData, formatEther, http, keccak256, parseAbi } from 'viem'
import { netlist, gateCount, inputCount, netlistHash } from './policy-netlist.mjs'
import { readFileSync } from 'node:fs'
const pin = JSON.parse(readFileSync('evidence/tapeout/xlayer-cerebr-1.json'))
const processor = '0xA93E807fAB41431827EBBa57443Fb687a95E2AA3'
const payment = '0xB6CEceAB302E2E4948951eE7843FC24E92933061'
const rpc = process.env.XLAYER_RPC || 'https://rpc.xlayer.tech'
const client = createPublicClient({transport:http(rpc)})
if (await client.getChainId() !== 196) throw Error('Expected X Layer')
const blockNumber = await client.getBlockNumber()
const processorAbi = parseAbi(['function transistors() view returns (address)','function TAPEOUT_FEE() view returns (uint256)',
  'function tapeout(bytes,uint32,uint32) payable returns(uint256)'])
const transistorAbi = parseAbi(['function mintPrice() view returns (uint256)','function protocolFee() view returns (uint256)',
  'function supplyCap() view returns (uint256)','function minted() view returns (uint256)','function mint(uint256,uint256) payable'])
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
const [mintPrice, protocolFee, cap, minted] = await Promise.all(['mintPrice','protocolFee','supplyCap','minted']
  .map(name=>read(transistors,transistorAbi,name)))
if (cap - minted < BigInt(gateCount)) throw Error('Processor supply is insufficient')
const mintValue = mintPrice * BigInt(gateCount) + protocolFee
console.log(JSON.stringify({chainId:196,blockNumber:String(blockNumber),processor,transistors,payment,netlistHash,gasPriceWei:String(gasPrice),
  protocolTotalOkb:formatEther(mintValue+registerValue),
  calls:[
    {action:'Mint 495 NAND',to:transistors,valueWei:String(mintValue),data:encodeFunctionData({abi:transistorAbi,functionName:'mint',args:[0n,BigInt(gateCount)]})},
    {action:'Register LastDrop netlist',to:processor,valueWei:String(registerValue),data:encodeFunctionData({abi:processorAbi,functionName:'tapeout',args:[netlist,inputCount,1]})},
  ]},null,2))
