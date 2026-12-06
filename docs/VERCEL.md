# Vercel release

LastDrop is a Vite static application. Use project `lastdrop`, repository `julianahonour/lastdrop`, production branch `main`, framework preset **Vite**, and the repository root. The settings in `vercel.json` install with `npm ci --include=dev`, build with `npm run build:vercel`, and serve `dist`. The SPA rewrites include activity, cases, proof, wallet, merchant, redemption, demo, pass and claim links. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

## Public build variables

| Key | Value |
| --- | --- |
| `VITE_CHAIN_ID` | `196` |
| `VITE_RPC_URL` | `https://rpc.xlayer.tech` |
| `VITE_LEDGER_ADDRESS` | `0x57A7885A4E35449a08f257beEF27EC2501BcBc2d` |
| `VITE_LEDGER_DEPLOYMENT_BLOCK` | `77797355` |
| `VITE_VERIFIED_CASES` | [Verified case manifest](../evidence/tapeout/mainnet-case-manifest.json) as compact JSON |
| `VITE_VERIFIED_CASE_START_BLOCK` | `77800745` |
| `VITE_VERIFIED_CASE_BLOCK` | `77800872` |
| `VERCEL_GIT_COMMIT_SHA` | Vercel system variable for Git builds, with system variables exposed |
| `LASTDROP_BUILD_COMMIT` | Full checked-out Git SHA for local prebuilt packaging |

Use the blockchain contract address, never the deployer's wallet. The production build validates the chain, address, block number, and commit marker. All `VITE_` values in the bundle are public. No API key or signer belongs in the hosted environment. [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables)

## Artifact-only publication after approval

To keep local signer tooling outside Vercel's upload, publish a prebuilt artifact from a separate staging directory. Build from the approved commit with the verified variables above and set `LASTDROP_BUILD_COMMIT` to that full Git SHA. Then run the local packaging command with a new path under `/tmp`.

```sh
npm ci --include=dev
export LASTDROP_BUILD_COMMIT="$(git rev-parse HEAD)"
export VITE_CHAIN_ID=196 VITE_RPC_URL=https://rpc.xlayer.tech
export VITE_LEDGER_ADDRESS=0x57A7885A4E35449a08f257beEF27EC2501BcBc2d
export VITE_LEDGER_DEPLOYMENT_BLOCK=77797355
export VITE_VERIFIED_CASE_START_BLOCK=77800745 VITE_VERIFIED_CASE_BLOCK=77800872
export VITE_VERIFIED_CASES="$(node -p "JSON.stringify(require('./evidence/tapeout/mainnet-case-manifest.json'))")"
npm run build:vercel
node scripts/package-vercel.mjs /tmp/lastdrop-approved-vercel
```

The staging directory contains only `.vercel/output/config.json` and `.vercel/output/static`. Connect that staging directory to the approved Vercel project after authorization, then publish with `vercel deploy --prebuilt --prod` from the staging directory. Keep Git-driven publication disabled when using this artifact-only workflow. The tracked Vite configuration also documents the dashboard settings. [Vercel Build Output API](https://vercel.com/docs/build-output-api)

## Current production deployment

The dedicated LastDrop project is in the authenticated Vercel Hobby workspace. Production uses static prebuilt artifacts from an isolated directory containing the verified ledger configuration and receipt manifest. The site serves frontend assets and public reads. No signer, journal, private configuration, or wallet credentials were included.

The public alias is [lastdrop-eosin.vercel.app](https://lastdrop-eosin.vercel.app). The artifact reports source checkpoint `8883ae0` through [build-info.json](https://lastdrop-eosin.vercel.app/build-info.json). The production deployment ID is `dpl_FZP3QYBzS94ENYhDGkgxmBq6daS4`.

The public acceptance command enables the case, pass and resale checks.

```sh
LASTDROP_REQUIRE_CASES=1 LASTDROP_PASS_ID=3 LASTDROP_OFFER_ID=1 \
  node scripts/production-smoke.mjs https://lastdrop-eosin.vercel.app \
  "$(git rev-parse 8883ae0)" 0x57A7885A4E35449a08f257beEF27EC2501BcBc2d
```
