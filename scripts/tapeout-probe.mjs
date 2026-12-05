import { createPublicClient, http, parseAbi, keccak256 } from 'viem'
const rpc = process.env.XLAYER_RPC || 'https://rpc.xlayer.tech'
const client = createPublicClient({ transport: http(rpc) })
const blockNumber = process.env.XLAYER_BLOCK ? BigInt(process.env.XLAYER_BLOCK) : await client.getBlockNumber()
const address = '0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF'
const abi = parseAbi([
  'function circuitInfo(uint256) view returns (uint32,uint32,uint32,uint32)',
  'function netlist(uint256) view returns (bytes)',
  'function eval(uint256,bytes) view returns (bytes)',
  'function factory() view returns (address)',
  'function transistors() view returns (address)',
  'function TAPEOUT_FEE() view returns (uint256)',
])
const read = (functionName, args = []) => client.readContract({ address, abi, functionName, args, blockNumber })
const chainId = await client.getChainId()
if (chainId !== 196) throw Error('Expected X Layer')
const circuitId = 1n
const [info, netlist, factory, transistors, fee, code] = await Promise.all([
  read('circuitInfo', [circuitId]), read('netlist', [circuitId]), read('factory'), read('transistors'),
  read('TAPEOUT_FEE'), client.getCode({ address, blockNumber })
])
const beaconSlot = '0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50'
const slot = await client.getStorageAt({ address, slot: beaconSlot, blockNumber })
const beacon = '0x' + slot.slice(-40)
const implementation = await client.readContract({ address: beacon, abi: parseAbi(['function implementation() view returns (address)']), functionName: 'implementation', blockNumber })
const implementationCode = await client.getCode({ address: implementation, blockNumber })
const vectors = await Promise.all(['0x00', '0x01', '0x02', '0x03'].map(async (input) => ({
  input, output: await read('eval', [circuitId, input])
})))
if (vectors.map(({output}) => output).join(',') !== '0x00,0x00,0x00,0x01') throw Error('Cerebr circuit 1 no longer matches AND')
console.log(JSON.stringify({chainId, blockNumber: String(blockNumber), address, circuitId: String(circuitId),
  info, factory, transistors, feeWei: String(fee), netlist, netlistHash: keccak256(netlist),
  processorCodeHash: keccak256(code), beacon, implementation, implementationCodeHash: keccak256(implementationCode), vectors}, null, 2))
