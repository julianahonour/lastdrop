import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createPublicClient, decodeEventLog, http, parseAbi } from 'viem'

const release = JSON.parse(readFileSync(new URL('../evidence/tapeout/mainnet-release.json', import.meta.url)))
const { receipts, settlement } = release
assert.equal(new Set(receipts.map(({hash}) => hash)).size, 22)
const sale = receipts.find(({name}) => name === 'accept')
assert.ok(sale)
const transferAbi = parseAbi(['event Transfer(address indexed from,address indexed to,uint256 value)'])
for (const url of release.rpcs) {
  const client = createPublicClient({ transport: http(url) })
  assert.equal(await client.getChainId(), 196)
  for (const entry of receipts) {
    const receipt = await client.getTransactionReceipt({ hash: entry.hash })
    assert.equal(receipt.status, 'success')
    assert.equal(receipt.blockNumber, BigInt(entry.block))
    assert.equal(receipt.blockHash.toLowerCase(), entry.blockHash.toLowerCase())
    if (entry !== sale) continue
    const transfers = receipt.logs.filter(log => log.address.toLowerCase() === settlement.token.toLowerCase())
      .map(log => decodeEventLog({ abi: transferAbi, ...log }).args)
    const [merchant, seller, buyer] = release.wallets.map(wallet => wallet.address.toLowerCase())
    const paid = address => transfers.filter(row => row.from.toLowerCase() === buyer && row.to.toLowerCase() === address)
      .reduce((total, row) => total + row.value, 0n)
    assert.equal(paid(seller), 405000n)
    assert.equal(paid(merchant), 45000n)
    assert.equal(transfers.reduce((total, row) => total + row.value, 0n), 450000n)
  }
  console.log(url + ': 22 successful receipts and exact native USDC split verified')
}
