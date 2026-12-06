# LastDrop

[Production website](https://lastdrop-eosin.vercel.app) · [Wallet-free interactive demo](https://lastdrop-eosin.vercel.app/demo) · [Verified mainnet cases](https://lastdrop-eosin.vercel.app/cases)

**Use it. Transfer it. Don't lose it.**

LastDrop is a wallet for prepaid coworking days. Operators fix the rules at issuance. Customers can use a portion, then transfer or resell eligible days with the original expiry intact.

The core journey is implemented. A LastDrop-specific NAND circuit authorized a real ledger transfer on a pinned X Layer fork. Public deployment awaits authorization. The local browser rehearsal uses a local policy and test token.

## Run locally

Requires Node.js 24 or later. Foundry binaries are installed by npm on supported platforms. The first Foundry build downloads Solidity 0.8.28.

```sh
npm ci
npm run rehearsal
```

Open `http://127.0.0.1:4174`. The rehearsal deploys to Anvil on port 18545, chain ID 31337. For a manual wallet walkthrough, configure a dedicated development wallet with disposable Anvil accounts from a local instance. Never use the local accounts on a public network. The browser suite connects controlled identities automatically.

1. Register the operator, create a service, create a 10-day package and issue it to a different wallet.
2. Open the pass in the holder wallet, request redemption of four days, then open the confirmed request as the issuing merchant and redeem it.
3. Open the holder's pass again, select three of the remaining six days and transfer them to a third wallet.
4. Open the new pass. Confirm both wallets hold three before further consumption. Redeem one day as the recipient with the operator.
5. Inspect `/activity` and `/proof` for the configured chain's receipts and the independently reproducible TapeOut evidence.

`npm run dev` starts the no-wallet public tour and proof without requiring a deployment. For public reads, configure `.env.example` values in your environment using an independently verified ledger address.

## Verify

```sh
npm run build
npm run test:contracts
npx playwright install chromium
npm run test:browser
XLAYER_BLOCK=77680227 node scripts/tapeout-probe.mjs
npm run test:fork
```

The fork tests use public read RPCs and synthetic funds. They do not broadcast. See [TapeOut integration](docs/TAPEOUT-INTEGRATION.md), [deployment](DEPLOYMENT.md), [mainnet preflight](docs/MAINNET-PREFLIGHT.md), [architecture](ARCHITECTURE.md), and [build status](BUILD-STATUS.md).
