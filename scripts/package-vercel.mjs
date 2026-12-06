import {mkdirSync, cpSync, readFileSync, writeFileSync} from 'node:fs'
import {join, resolve} from 'node:path'

const base = process.argv[2]
if (!base || !base.startsWith('/tmp/') || !resolve(base).startsWith('/tmp/')) throw Error('Supply a new /tmp directory for the public Vercel artifact.')
const metadata = JSON.parse(readFileSync('dist/build-info.json','utf8'))
if (metadata.chainId !== 196 || !/^[a-f0-9]{40}$/.test(metadata.commit)) throw Error('Build Vercel metadata first.')
const output = join(base,'.vercel','output')
mkdirSync(base,{mode:0o700})
mkdirSync(output,{recursive:true})
cpSync('dist',join(output,'static'),{recursive:true})
const routes = [
  {handle:'filesystem'},
  {src:'/(wallet|merchant|proof|activity|redeem|cases|demo)/?',dest:'/index.html'},
  {src:'/(passes|claim)/[0-9]+/?',dest:'/index.html'},
]
writeFileSync(join(output,'config.json'),JSON.stringify({version:3,routes},null,2)+'\n')
