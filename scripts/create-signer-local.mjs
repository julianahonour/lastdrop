import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'node:http'
import { getAddress } from 'viem'

const directory = 'keystores'
const account = 'lastdrop-mainnet'
const path = directory + '/' + account
if (existsSync(path)) throw Error('The LastDrop signer already exists.')
process.umask(0o077)
mkdirSync(directory,{recursive:true,mode:0o700})
chmodSync(directory,0o700)

const host = '127.0.0.1'
const listenPort = Number(process.env.LASTDROP_SETUP_PORT ?? 4176)
const route = '/' + randomBytes(32).toString('hex')
const csrf = randomBytes(32).toString('hex')
let creating = false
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
    response.end(`<!doctype html><meta charset="utf-8"><title>LastDrop signer</title><h1>Create the LastDrop signer</h1>
      <p>Choose a unique passphrase and save it in your password manager. It stays on this computer.</p>
      <form method="post"><input type="hidden" name="csrf" value="${csrf}"><p><label>New passphrase <input name="passphrase" type="password" autocomplete="new-password" required minlength="16" maxlength="128"></label></p>
      <p><label>Confirm passphrase <input name="confirm" type="password" autocomplete="new-password" required minlength="16" maxlength="128"></label></p>
      <button>Create encrypted keystore</button></form>`)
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
  if (creating || existsSync(path)) {
    response.writeHead(409).end('A signer is already being created.')
    return
  }
  creating = true
  const cast = spawn('./node_modules/.bin/cast',['wallet','new',directory,account,'--json'],
    {env:{...process.env,CAST_PASSWORD:passphrase},stdio:['ignore','pipe','ignore']})
  let identity = ''
  cast.stdout.setEncoding('utf8').on('data',chunk=>{ identity += chunk })
  cast.once('error',()=>{ console.error('Signer setup could not start Foundry.') })
  cast.once('close',code=>{
    if (code !== 0) { creating=false; response.writeHead(500).end('Foundry could not create the signer.'); return }
    try {
      const keystore = JSON.parse(readFileSync(path,'utf8'))
      chmodSync(path,0o600)
      if (keystore.version !== 3 || !keystore.crypto?.ciphertext) throw Error('Missing Web3 encryption.')
      const [{address:publicAddress}] = JSON.parse(identity)
      const address = getAddress(publicAddress)
      writeFileSync(path+'.address',address+'\n',{flag:'wx',mode:0o600})
      response.end('Public LastDrop deployment address: '+address)
      console.log(address)
      server.close()
    } catch {
      response.writeHead(500).end('Could not validate the encrypted keystore.')
      server.close()
    }
  })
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
