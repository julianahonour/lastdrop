# Vercel release

LastDrop is a Vite static application. Use project `lastdrop`, repository `julianahonour/lastdrop`, production branch `main`, framework preset **Vite**, and the repository root. The settings in `vercel.json` install with `npm ci --include=dev`, build with `npm run build:vercel`, and serve `dist`. The SPA rewrites include activity, cases, proof, wallet, merchant, redemption, pass and claim links. [Vite on Vercel](https://vercel.com/docs/frameworks/frontend/vite)

## Public build variables

| Key | Value |
| --- | --- |
| `VITE_CHAIN_ID` | `196` |
| `VITE_RPC_URL` | `https://rpc.xlayer.tech` |
| `VITE_LEDGER_ADDRESS` | Verified creation receipt's ledger address |
| `VITE_LEDGER_DEPLOYMENT_BLOCK` | Verified creation receipt's block number, in decimal |
| `VITE_VERIFIED_CASES` | Optional JSON object described in the [case manifest reference](RENDER.md#dashboard-settings-after-approval). Provide only verified mainnet hashes. |
| `VERCEL_GIT_COMMIT_SHA` | Vercel system variable for Git builds, with system variables exposed |
| `LASTDROP_BUILD_COMMIT` | Full checked-out Git SHA for local prebuilt packaging |

Use the blockchain contract address, never the deployer's wallet. The production build validates the chain, address, block number, and commit marker. All `VITE_` values in the bundle are public. No API key or signer belongs in the hosted environment. [Vercel system variables](https://vercel.com/docs/environment-variables/system-environment-variables)

## Artifact-only publication after approval

To keep local signer tooling outside Vercel's upload, publish a prebuilt artifact from a separate staging directory. Build from the approved commit with the verified variables above and set `LASTDROP_BUILD_COMMIT` to that full Git SHA. Then run the local packaging command with a new path under `/tmp`.

```sh
npm ci --include=dev
npm run build:vercel
node scripts/package-vercel.mjs /tmp/lastdrop-approved-vercel
```

The staging directory contains only `.vercel/output/config.json` and `.vercel/output/static`. Connect that staging directory to the approved Vercel project after authorization, then publish with `vercel deploy --prebuilt --prod` from the staging directory. Keep Git-driven publication disabled when using this artifact-only workflow. The tracked Vite configuration also documents the dashboard settings. [Vercel Build Output API](https://vercel.com/docs/build-output-api)

After publication, compare `/build-info.json` with the approved commit and ledger. Run `node scripts/production-smoke.mjs https://<site>.vercel.app <full-commit-sha> <ledger-address>`. Verify controlled receipt links and wallet flows, inspect desktop, tablet and mobile screenshots, and reconcile case balances with mainnet receipts. The production site remains unpublished.

## Account check

Vercel CLI authentication succeeded in the accessible Hobby workspace. The checkout has no local project link and the workspace project inventory contains no LastDrop project. No project was linked, created or deployed. Confirm the intended project or authorize creating it when approving publication.

When the ledger and case receipts are verified and publication is separately approved, recheck the Hobby workspace for the intended project before creation. If it is still absent, the authenticated project command is `vercel project create lastdrop --scope julianahonour20-8470s-projects`. Link only the public artifact staging directory using `vercel link --yes --project lastdrop --scope julianahonour20-8470s-projects` from that staging directory. Recheck the resulting project name and scope before any publish command. Keep this source checkout and its excluded signer files outside the upload directory.
