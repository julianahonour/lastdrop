import { readdirSync, writeFileSync } from 'node:fs'
import { isAddress } from 'viem'

const { VITE_LEDGER_ADDRESS, VITE_LEDGER_DEPLOYMENT_BLOCK, VITE_CHAIN_ID, RENDER_GIT_COMMIT } = process.env
if (VITE_CHAIN_ID !== '196' || !isAddress(VITE_LEDGER_ADDRESS || '') ||
    !/^[1-9]\d{0,17}$/.test(VITE_LEDGER_DEPLOYMENT_BLOCK || '')) {
  throw Error('Render requires the verified X Layer ledger address and deployment block.')
}
if (!/^[a-f0-9]{40}$/.test(RENDER_GIT_COMMIT || '')) throw Error('Render Git commit is missing or invalid.')
const published = readdirSync('dist',{recursive:true})
if (published.some(path=>/(?:keystore|\.env|sign-release|prepare-release-signers|create-signer)/i.test(path))) {
  throw Error('Private tooling or configuration appeared in the static artifact.')
}
writeFileSync('dist/build-info.json',JSON.stringify({commit:RENDER_GIT_COMMIT,chainId:196,ledger:VITE_LEDGER_ADDRESS,
  deploymentBlock:VITE_LEDGER_DEPLOYMENT_BLOCK})+'\n')
