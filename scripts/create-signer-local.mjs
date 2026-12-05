import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { getAddress, recoverMessageAddress } from 'viem'

const directory = 'keystores'
const account = 'lastdrop-mainnet'
const path = directory + '/' + account
const release = process.argv.includes('--release')
const expected = '0x2dFA9a152F2C9441e96Ed5307733F717E3165426'
if (!release && existsSync(path)) throw Error('The LastDrop signer already exists.')
if (release && (!existsSync(path) || getAddress(readFileSync(path+'.address','utf8').trim()) !== expected)) {
  throw Error('The confirmed LastDrop signer is required.')
}
const roles = ['lastdrop-holder','lastdrop-buyer']
const challenge = 'LastDrop local signer check only. No transaction, permit or approval. Nonce: ' + randomBytes(24).toString('hex')
process.umask(0o077)
mkdirSync(directory,{recursive:true,mode:0o700})
chmodSync(directory,0o700)

const host = '127.0.0.1'
const listenPort = Number(process.env.LASTDROP_SETUP_PORT ?? 4176)
const route = '/' + randomBytes(32).toString('hex')
const csrf = randomBytes(32).toString('hex')
let creating = false
function run(command,args,options) {
  return new Promise((resolve,reject) => {
    const child = spawn(command,args,{stdio:[options.input ? 'pipe' : 'ignore','pipe','ignore'],env:options.env ?? process.env})
    let output = ''
    child.stdout.setEncoding('utf8').on('data',chunk=>{ output += chunk })
    child.once('error',reject)
    child.once('close',code=>code===0 ? resolve(output.trim()) : reject(Error('Local Foundry operation failed.')))
    if (options.input) child.stdin.end(options.input)
  })
}

function assertKeystore(file) {
  const key = JSON.parse(readFileSync(file,'utf8'))
  if (key.version !== 3 || !key.crypto?.ciphertext) throw Error('Missing Web3 encryption.')
  chmodSync(file,0o600)
}

async function createAccount(name,password) {
  const file = directory+'/'+name
  const addressFile = file+'.address'
  if (existsSync(file)) {
    assertKeystore(file)
    if (!existsSync(addressFile)) throw Error('Existing keystore has no verified public address.')
    return getAddress(readFileSync(addressFile,'utf8').trim())
  }
  const output = await run('./node_modules/.bin/cast',['wallet','new',directory,name,'--json'],
    {env:{...process.env,CAST_PASSWORD:password}})
  assertKeystore(file)
  const [{address:publicAddress}] = JSON.parse(output)
  const address = getAddress(publicAddress)
  writeFileSync(addressFile,address+'\n',{flag:'wx',mode:0o600})
  return address
}

const server = createServer(async (request,response) => {
  response.setHeader('Content-Type','text/html; charset=utf-8')
  response.setHeader('Cache-Control','no-store')
  // Chromium can send an opaque Origin on form POSTs with no-referrer.
  // This policy sends no referrer to any other origin.
  response.setHeader('Referrer-Policy','same-origin')
  response.setHeader('Content-Security-Policy',"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  const authority = `${host}:${server.address().port}`
  const origin = 'http://' + authority
  if (request.url !== route || request.headers.host !== authority) {
    response.writeHead(404).end('Page not found.')
    return
  }
  if (request.method === 'GET') {
    const title = release ? 'Verify LastDrop release signers' : 'Create the LastDrop signer'
    const fields = release
      ? '<p><label>Existing deployment passphrase <input name="deployment" type="password" autocomplete="current-password" required maxlength="128"></label></p>'
      : ''
    response.end(`<!doctype html><meta charset="utf-8"><title>${title}</title><h1>${title}</h1>
      <p>${release ? 'Sign a local test message with the existing deployment signer and create encrypted holder and buyer wallets. No transaction will be sent.' : 'Choose a unique passphrase and save it in your password manager.'}</p>
      <form method="post"><input type="hidden" name="csrf" value="${csrf}">${fields}
      <p><label>${release ? 'New demo wallets passphrase' : 'New passphrase'} <input name="passphrase" type="password" autocomplete="new-password" required minlength="16" maxlength="128"></label></p>
      <p><label>Confirm new passphrase <input name="confirm" type="password" autocomplete="new-password" required minlength="16" maxlength="128"></label></p>
      <button>${release ? 'Verify and prepare wallets' : 'Create encrypted keystore'}</button></form>`)
    return
  }
  const reject = (status, reason) => {
    console.error('Signer setup rejected: ' + reason)
    response.writeHead(status).end('Request rejected.')
  }
  if (request.method !== 'POST') return reject(405, 'method')
  if (request.headers.origin !== origin) {
    return reject(403, request.headers.origin === 'null' ? 'opaque origin' : 'origin mismatch or missing')
  }
  if (request.headers['sec-fetch-site'] && request.headers['sec-fetch-site'] !== 'same-origin') {
    return reject(403, 'cross-origin browser context')
  }
  if (request.headers['content-type']?.split(';')[0] !== 'application/x-www-form-urlencoded') {
    return reject(415, 'content type')
  }
  if (creating) return reject(409, 'creation already in progress')
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 4000) {
      response.writeHead(413).end('Request too long.')
      return
    }
  }
  const data = new URLSearchParams(body)
  if (data.get('csrf') !== csrf) return reject(403, 'form token mismatch')
  const passphrase = data.get('passphrase')
  if (!passphrase || passphrase.length < 16 || passphrase.length > 128 || passphrase.includes('\0') || passphrase !== data.get('confirm')) {
    response.writeHead(400).end('Use matching passphrases of at least 16 characters. Go back and try again.')
    return
  }
  if (creating || (!release && existsSync(path))) {
    response.writeHead(409).end('A signer is already being created.')
    return
  }
  creating = true
  try {
    if (release) {
      const deployment = data.get('deployment')
      if (!deployment || deployment.includes('\0') || deployment === passphrase) throw Error('Use a distinct demo passphrase.')
      assertKeystore(path)
      const signature = await run('python3',['scripts/sign-release-challenge.py',path,challenge],{input:deployment})
      const recovered = await recoverMessageAddress({message:challenge,signature})
      if (recovered !== expected) throw Error('The deployment signature does not match the expected public address.')
      const wallets = {deployment:recovered, holder:await createAccount(roles[0],passphrase), buyer:await createAccount(roles[1],passphrase)}
      for (const [role,address] of Object.entries(wallets).filter(([role])=>role!=='deployment')) {
        const signature = await run('python3',['scripts/sign-release-challenge.py',directory+'/lastdrop-'+role,challenge],{input:passphrase})
        if (await recoverMessageAddress({message:challenge,signature}) !== address) throw Error('Demo signer verification failed.')
      }
      console.log(JSON.stringify({verified:true,...wallets}))
      response.setHeader('Content-Type','text/plain; charset=utf-8')
      response.end(Object.entries(wallets).map(([role,address])=>role+': '+address).join('\n'))
    } else {
      const address = await createAccount(account,passphrase)
      response.end('Public LastDrop deployment address: '+address)
      console.log(address)
    }
    server.close()
  } catch {
    creating = false
    response.writeHead(400).end('Local verification failed. Check the passphrases and use a different passphrase for the demo wallets, then go back and retry.')
  }

})
const expiry = setTimeout(() => { if (!creating) server.close() }, 30 * 60 * 1000)
expiry.unref()
server.listen(listenPort,host,()=>{
  const url = `http://${host}:${server.address().port}${route}`
  console.log('Private local signer setup: '+url)
  if (process.argv.includes('--open-windows')) {
    const opener = spawn('/mnt/c/Windows/System32/WindowsPowerShell/v1.0/powershell.exe',[
      '-NoProfile','-NonInteractive','-Command',`$ErrorActionPreference = 'Stop'; if ((Invoke-WebRequest -UseBasicParsing -TimeoutSec 8 '${url}').StatusCode -ne 200) { exit 1 }; Start-Process '${url}'`
    ],{stdio:'ignore'})
    opener.once('close',code=>{
      if (code === 0) console.log('Windows localhost check passed and the default browser was opened.')
      else console.error('Windows localhost check or browser launch failed. Use the hidden terminal prompt.')
    })
    opener.once('error',()=>console.error('Windows PowerShell could not be started.'))
  }
})
