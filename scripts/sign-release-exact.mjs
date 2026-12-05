// Foundry's password-file input trims whitespace. This fallback preserves the original bytes.
import { createDecipheriv, scryptSync, timingSafeEqual } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { keccak256, toHex } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'

const [file, message] = process.argv.slice(2)
if (!message?.startsWith('LastDrop local signer check only.')) process.exit(1)

function hex(value, bytes) {
  if (typeof value !== 'string' || value.length !== bytes * 2 || !/^[a-f0-9]+$/i.test(value)) {
    throw Error('Invalid keystore encoding')
  }
  return Buffer.from(value, 'hex')
}

let password, derived, privateKey
try {
  password = readFileSync(0)
  const { version, crypto } = JSON.parse(readFileSync(file, 'utf8'))
  const { n, r, p, dklen, salt } = crypto.kdfparams
  if (version !== 3 || crypto.kdf !== 'scrypt' || crypto.cipher !== 'aes-128-ctr' ||
      dklen !== 32 || !Number.isInteger(n) || n < 8192 || n > 262144 || r !== 8 || p !== 1) {
    throw Error('Unsupported Foundry keystore')
  }
  const ciphertext = hex(crypto.ciphertext, 32)
  derived = scryptSync(password, hex(salt, 32), dklen, { N:n, r, p, maxmem: 300 * 1024 * 1024 })
  const mac = Buffer.from(keccak256(Buffer.concat([derived.subarray(16, 32), ciphertext])).slice(2), 'hex')
  if (!timingSafeEqual(mac, hex(crypto.mac, 32))) throw Error('Incorrect password')
  const decipher = createDecipheriv('aes-128-ctr', derived.subarray(0, 16), hex(crypto.cipherparams.iv, 16))
  privateKey = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  const account = privateKeyToAccount(toHex(privateKey))
  process.stdout.write(await account.signMessage({message}))
} catch {
  process.exitCode = 1
} finally {
  password?.fill(0)
  derived?.fill(0)
  privateKey?.fill(0)
}
