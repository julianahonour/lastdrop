# Render release

LastDrop is a Vite static site. Render serves the built `dist` directory from its CDN. This release needs no Node web service, start command, port, host bind, server health check, database, signer, background job or other paid resource. Render static sites can consume workspace bandwidth and build-minute allowances. Confirm the workspace's free allowances before enabling publication. [Render Static Sites](https://render.com/docs/static-sites) · [Blueprint reference](https://render.com/docs/blueprint-spec)

## Dashboard settings after approval

1. Open Render Dashboard and create **New → Static Site** from `julianahonour/lastdrop`, branch `main`. Use the repository root, with the Root Directory field empty. Alternatively import the root `render.yaml` as a Blueprint after approval.
2. Set the build command to `npm ci --include=dev && npm run build:render` and Publish Directory to `dist`. Turn auto-deploy off for the initial release. Set rewrite source `/*` and destination `/index.html`. Static assets should be served normally.
3. Add only the following build environment variables.

| Variable | Value |
| --- | --- |
| `NODE_VERSION` | `24.22.1` |
| `VITE_CHAIN_ID` | `196` |
| `VITE_RPC_URL` | `https://rpc.xlayer.tech` or a verified browser-callable public endpoint |
| `VITE_LEDGER_ADDRESS` | Verified LastDrop contract creation receipt address |
| `VITE_LEDGER_DEPLOYMENT_BLOCK` | Decimal block number from that same successful receipt |
| `VITE_VERIFIED_CASES` | Optional one-line case manifest populated only from confirmed mainnet evidence |
| `RENDER_GIT_COMMIT` | Set automatically by Render |

The case manifest is a JSON object with `chainId: 196`, `ledger` equal to the deployed address, and a `cases` map. Keys are `recovery`, `gift` and `protection`. Each case has a `transactions` array of confirmed LastDrop ledger hashes. For recovery and gift supply `rootId` as the decimal string from the actual `Issued` event. The hashes must all be associated with the case. The case page verifies successful ledger receipts and reads policy and remaining balances at the last receipt block. Simulations belong in the linked evidence and should never be entered as transactions. The browser never needs a signer or any secret environment variable.

4. Publish the approved commit and compare `/build-info.json` with the approved Git SHA, chain, verified ledger address and deployment block.
5. Run `node scripts/production-smoke.mjs "https://<site>.onrender.com" "<git-sha>" "<ledger-address>"`. Optional `LASTDROP_PASS_ID` and `LASTDROP_OFFER_ID` enable receipt-derived direct-link smoke checks. Set `LASTDROP_REQUIRE_CASES=1` when mainnet cases have been configured. Manually try merchant, holder, and buyer states with controlled wallets and wallet-network checks. Reconcile UI settlement and explorer links with chain receipts.
6. Verify public paths for activity, cases, proof, pass, claims, and redemption. Attempting to navigate to a local signer-script path must return no script. Static CDN hosting has no app process cold start. Measure public RPC latency separately after release.

No external site or paid resource has been created. The local test used placeholder deployment metadata solely to exercise static build validation. The build verifies the publish directory has no signer files and writes the public Git commit marker.
