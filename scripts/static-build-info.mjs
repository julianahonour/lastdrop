import { readdirSync, writeFileSync } from 'node:fs'
import { isAddress, zeroAddress } from 'viem'

const { VITE_LEDGER_ADDRESS, VITE_LEDGER_DEPLOYMENT_BLOCK, VITE_CHAIN_ID, RENDER_GIT_COMMIT, VERCEL_GIT_COMMIT_SHA, LASTDROP_BUILD_COMMIT } = process.env
const commit = VERCEL_GIT_COMMIT_SHA || RENDER_GIT_COMMIT || LASTDROP_BUILD_COMMIT
const deploymentWallet = '0x2dfa9a152f2c9441e96ed5307733f717e3165426'
if (VITE_CHAIN_ID !== '196' || !isAddress(VITE_LEDGER_ADDRESS || '') || VITE_LEDGER_ADDRESS === zeroAddress ||
    VITE_LEDGER_ADDRESS.toLowerCase() === deploymentWallet ||
    !/^[1-9]\d{0,17}$/.test(VITE_LEDGER_DEPLOYMENT_BLOCK || '')) {
  throw Error('The production build requires the verified X Layer ledger address and deployment block.')
}
if (!/^[a-f0-9]{40}$/.test(commit || '')) throw Error('Build Git commit is missing or invalid.')
const published = readdirSync('dist',{recursive:true})
if (published.some(path=>/(?:keystore|\.env|sign-release|prepare-release-signers|create-signer)/i.test(path))) {
  throw Error('Private tooling or configuration appeared in the static artifact.')
}
writeFileSync('dist/build-info.json',JSON.stringify({commit,chainId:196,ledger:VITE_LEDGER_ADDRESS,
  deploymentBlock:VITE_LEDGER_DEPLOYMENT_BLOCK})+'\n')
