import { writeFileSync } from 'node:fs'
import { keccak256, toHex } from 'viem'

export const inputCount = 65
const gates = []
function nand(a, b) {
  gates.push([a, b])
  return inputCount + 1 + gates.length
}
const not = (a) => nand(a, a)
const and = (a, b) => not(nand(a, b))
const or = (a, b) => nand(not(a), not(b))
const pins = (start, width) => Array.from({length: width}, (_, i) => start + i + 2)

function less(a, b) {
  let result = 0
  for (let i = 0; i < a.length; i++) {
    const left = not(a[i])
    result = or(and(left, b[i]), and(or(left, b[i]), result))
  }
  return result
}

const requested = pins(0, 16)
const available = pins(16, 16)
const used = pins(32, 8)
const limit = pins(40, 8)
const maximum = pins(48, 16)
const [enabled] = pins(64, 1)
const positive = requested.reduce(or)
const withinBalance = not(less(available, requested))
const withinMaximum = not(less(maximum, requested))
and(and(enabled, positive), and(and(withinBalance, withinMaximum), less(used, limit)))

const bytes = Buffer.alloc(gates.length * 7)
gates.forEach(([a, b], index) => {
  bytes.writeUIntBE(a, index * 7 + 1, 3)
  bytes.writeUIntBE(b, index * 7 + 4, 3)
})
export const netlist = toHex(bytes)
export const netlistHash = keccak256(netlist)
export const gateCount = gates.length

if (process.argv.includes('--write')) {
  writeFileSync('evidence/tapeout/lastdrop-policy.json', JSON.stringify({inputCount, gateCount, netlistHash, netlist}, null, 2) + '\n')
  console.log({inputCount, gateCount, netlistHash})
}
