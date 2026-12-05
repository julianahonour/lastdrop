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
const port = 4176
const origin = `http://${host}:${port}`
const route = '/' + (process.env.LASTDROP_SETUP_ID || randomBytes(32).toString('hex'))
let creating = false
const server = createServer(async (request,response) => {
  response.setHeader('Content-Type','text/html; charset=utf-8')
  response.setHeader('Cache-Control','no-store')
  response.setHeader('Referrer-Policy','no-referrer')
  response.setHeader('Content-Security-Policy',"default-src 'none'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'")
  if (request.url !== route || request.headers.host !== `${host}:${port}`) {
    response.writeHead(404).end('Page not found.')
    return
  }
  if (request.method === 'GET') {
    response.end(`<!doctype html><meta charset="utf-8"><title>LastDrop signer</title><h1>Create the LastDrop signer</h1>
      <p>Choose a unique passphrase and save it in your password manager. It stays on this computer.</p>
      <form method="post"><p><label>New passphrase <input name="passphrase" type="password" autocomplete="new-password" required minlength="16" maxlength="128"></label></p>
      <p><label>Confirm passphrase <input name="confirm" type="password" autocomplete="new-password" required minlength="16" maxlength="128"></label></p>
      <button>Create encrypted keystore</button></form>`)
    return
  }
  if (request.method !== 'POST' || request.headers.origin !== origin || creating) {
    response.writeHead(403).end('Request rejected.')
    return
  }
  let body = ''
  for await (const chunk of request) {
    body += chunk
    if (body.length > 4000) {
      response.writeHead(413).end('Request too long.')
      return
    }
  }
  const data = new URLSearchParams(body)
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
  cast.once('error',()=> { creating = false; response.writeHead(500).end('Could not start Foundry.') })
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
server.listen(port,host,()=>console.log('Private local signer setup: '+origin+route))
