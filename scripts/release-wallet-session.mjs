import {spawnSync} from 'node:child_process'
import {createDecipheriv,scryptSync,timingSafeEqual} from 'node:crypto'
import {lstatSync,readFileSync} from 'node:fs'
import {keccak256,toHex} from 'viem'
import {privateKeyToAccount} from 'viem/accounts'

function hex(value, length) {
  if(typeof value!=='string' || value.length!==length*2 || !/^[a-f0-9]+$/i.test(value)) throw Error('Invalid keystore encoding.')
  return Buffer.from(value,'hex')
}

export function unlockWallet(path,password) {
  const stat=lstatSync(path)
  if(!stat.isFile() || (stat.mode&0o077)!==0) throw Error('Expected a private regular keystore file.')
  const {version,crypto}=JSON.parse(readFileSync(path,'utf8'))
  const {n,r,p,dklen,salt}=crypto.kdfparams
  if(version!==3 || crypto.kdf!=='scrypt' || crypto.cipher!=='aes-128-ctr' ||
     dklen!==32 || !Number.isInteger(n) || n<8192 || n>262144 || r!==8 || p!==1) throw Error('Unsupported encrypted keystore.')
  const cipher=hex(crypto.ciphertext,32)
  const derived=scryptSync(password,hex(salt,32),32,{N:n,r,p,maxmem:300*1024*1024})
  let key
  let macInput
  try {
    macInput=Buffer.concat([derived.subarray(16),cipher])
    const mac=Buffer.from(keccak256(macInput).slice(2),'hex')
    if(!timingSafeEqual(mac,hex(crypto.mac,32))) throw Error('Keystore could not be unlocked.')
    const decipher=createDecipheriv('aes-128-ctr',derived.subarray(0,16),hex(crypto.cipherparams.iv,16))
    key=decipher.update(cipher)
    decipher.final()
    return privateKeyToAccount(toHex(key))
  } finally {
    key?.fill(0)
    macInput?.fill(0)
    derived.fill(0)
  }
}

export function privatePrompt(label) {
  const prompt=spawnSync('python3',['-c',[
    'import getpass, sys, warnings',
    'warnings.simplefilter("error", getpass.GetPassWarning)',
    'if not sys.stdin.isatty(): raise SystemExit(1)',
    'p=getpass.getpass(sys.argv[1]).encode()',
    'if not p or len(p)>1024: raise SystemExit(1)',
    'sys.stdout.buffer.write(p)',
  ].join('\n'),label],{stdio:['inherit','pipe','inherit']})
  if(prompt.status!==0 || !prompt.stdout?.length) throw Error('Hidden terminal prompt canceled or unavailable.')
  return prompt.stdout
}
