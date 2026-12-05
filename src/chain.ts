import { createPublicClient, createWalletClient, defineChain, http, custom, isAddress, parseAbi, type Address, type EIP1193Provider } from 'viem'
import { abi } from './ledger-abi'

export const chainId = Number(import.meta.env.VITE_CHAIN_ID || 196)
const rpc = import.meta.env.VITE_RPC_URL || 'https://rpc.xlayer.tech'
export const chain = defineChain({
  id: chainId, name: chainId === 196 ? 'X Layer' : 'Local rehearsal',
  nativeCurrency: { name: chainId === 196 ? 'OKB' : 'Test ether', symbol: chainId === 196 ? 'OKB' : 'ETH', decimals: 18 },
  rpcUrls: { default: { http: [rpc] } },
  ...(chainId === 196 ? { blockExplorers: { default: { name: 'X Layer Explorer', url: 'https://www.okx.com/web3/explorer/xlayer' } } } : {}),
})

const configured = import.meta.env.VITE_LEDGER_ADDRESS || ''
export const deployment = isAddress(configured) ? configured : undefined
export const reader = createPublicClient({ chain, transport: http(rpc, {timeout: 12_000, retryCount: 1}) })
export const wallet = (provider: EIP1193Provider) => createWalletClient({chain, transport: custom(provider)})
export const tokenAbi = parseAbi(['function approve(address spender,uint256 value) returns (bool)'])
export const provider = () => (window as Window & {ethereum?: EIP1193Provider}).ethereum

export function contract() {
  if (!deployment) throw Error('A LastDrop deployment is not configured.')
  return { abi, address: deployment } as const
}

export const date = (seconds: bigint) => new Intl.DateTimeFormat('en', { dateStyle:'medium', timeStyle:'short', timeZone:'UTC' }).format(Number(seconds) * 1000) + ' UTC'
export const short = (address: Address) => address.slice(0, 6) + '…' + address.slice(-4)
export const message = (error: unknown) => error instanceof Error && 'shortMessage' in error ? String(error.shortMessage) : error instanceof Error ? error.message : 'The request failed.'
