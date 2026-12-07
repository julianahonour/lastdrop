# LastDrop

Make prepaid service credits portable before they become worthless.

**Stop losing money on services you have already paid for but cannot use.**

LastDrop lets participating businesses issue credits that customers can redeem, gift or resell under the business’s original conditions. The verified release demonstrates prepaid coworking days. The model can extend to other limited-duration services when their issuers participate.

Built on **X Layer** for verifiable ownership and native USDC settlement. **TapeOut** powers the implemented transfer authorization mechanism.

[Product](https://lastdrop-eosin.vercel.app) · [Launch app](https://lastdrop-eosin.vercel.app/wallet) · [Watch demo](https://lastdrop-eosin.vercel.app/#watch) · [Interactive demo](https://lastdrop-eosin.vercel.app/demo) · [Verified cases](https://lastdrop-eosin.vercel.app/cases) · [Mainnet activity](https://lastdrop-eosin.vercel.app/activity?through=77800872) · [Mainnet proof](https://lastdrop-eosin.vercel.app/proof)

![LastDrop homepage showing the verified credit and payment flow](evidence/visual/review-credit-flow-desktop.png)

## Evaluate LastDrop in 60 seconds

1. Open the [homepage](https://lastdrop-eosin.vercel.app) to see the pitch and how eligible paid credits move with their original rules.
2. Start the [wallet-free demo](https://lastdrop-eosin.vercel.app/demo) and replay the purchase. Watch the 0.45 USDC payment split into 0.405 for the seller and 0.045 for the merchant.
3. Try the [gifting case](https://lastdrop-eosin.vercel.app/cases#gift). Two of five days move without payment. In the demo, select **Test merchant protections** and attempt a zero-day transfer to see the rejection.
4. Open the [settlement receipt](https://www.oklink.com/x-layer/evm/tx/0xf3f963f459d1c13128d2aecfcf2b967758834e9deb056ca0ea3344455c3b9930) and [TapeOut circuit 24 proof](https://lastdrop-eosin.vercel.app/proof).
5. For the complete commercial and technical story, [watch the 2:33 narrated film](https://lastdrop-eosin.vercel.app/#watch).

### Independently verify the settlement

Open the settlement receipt and inspect its token transfers. The native USDC contract shown in the deployment table emitted two transfers from the buyer in that transaction. The raw amounts are 405000 and 45000 at six decimals, for 0.405 and 0.045 USDC. The same receipt contains the ledger's sale event. After installing dependencies, run `node scripts/verify-public-receipts.mjs` to check all 22 receipts and both transfers directly against both official X Layer RPCs. No wallet or funds are required. [Release manifest](evidence/tapeout/mainnet-release.json) · [Verification script](scripts/verify-public-receipts.mjs)

## Built with X Layer and TapeOut

**X Layer** records issuance, ownership changes and redemption, and settles native USDC in the same transaction that delivers resold credits. **TapeOut** evaluates the requested quantity, available balance, transfer limits and transfer eligibility using circuit 24. The [policy adapter](contracts/src/TapeOutPolicy.sol) pins the processor and netlist. The [ledger](contracts/src/LastDrop.sol) separately checks expiry, ownership, buyer eligibility, redemption authorization and payment. [Circuit specification and reproduction](docs/TAPEOUT-INTEGRATION.md)

## The problem and solution

Prepaid bundles save customers from buying each unit separately. A change of plans can leave paid units stranded at expiry. Instead of extending expiry or issuing extra units, LastDrop lets a business authorize eligible credits to move to another holder with the original rules attached.

Bankrate’s September 2024 survey estimated about **$27 billion** in outstanding unused U.S. gift cards, vouchers and store credits. **43%** of U.S. adults reported holding one or more. Separately, alt.f’s published On-The-Go coworking terms illustrate expiry without rollover and restrictions on transfers to other companies. [Bankrate’s release](https://www.bankrate.com/f/102997/x/c53caa68d4/gift-card-survey-press-release.pdf) · [alt.f policy](https://products.altfcoworking.com/policies/on-the-go)

1. A merchant publishes a package and issues credits to a customer.
2. The customer authorizes redemption of the units they use.
3. The customer can gift eligible units or list a fixed-price sale with an optional named buyer.
4. A recipient gets the original expiry and terms. A resale pays the seller and merchant together in native USDC.

## Verified commercial demonstration

The controlled ten-day bundle used four days, transferred three, and resold the last three. The buyer paid **0.45 USDC**, the seller received **0.405 USDC**, and the merchant received **0.045 USDC**. A separate five-day bundle demonstrated gifting and recipient redemption.

Across **22 successful mainnet transactions**, including 19 customer-journey transactions, **15 credits were issued**, **7 redeemed**, and **8 remained outstanding** at the release checkpoint. Total gas and protocol expenditure was **0.002192080151604007 OKB**. These transactions demonstrate functionality using controlled wallets. [Full verified receipt index](evidence/tapeout/mainnet-release.json) · [Settlement receipt](https://www.oklink.com/x-layer/evm/tx/0xf3f963f459d1c13128d2aecfcf2b967758834e9deb056ca0ea3344455c3b9930)

| Deployment | X Layer mainnet, chain ID 196 |
| --- | --- |
| Ledger | `0x57A7885A4E35449a08f257beEF27EC2501BcBc2d` |
| Policy adapter | `0x7b079bc7a4A4056B35Ba63d6331C9ED815cE3967` |
| TapeOut processor #180 | `0x7335a50819d44402e3D5E00239bBB80A13E7308F` |
| Circuit | 24, 495 NAND gates |
| Native USDC | `0xB6CEceAB302E2E4948951eE7843FC24E92933061` |
| Deployment / final journey block | 77797355 / 77800872 |

## Architecture

```mermaid
flowchart LR
    Customer[Customer workspace] --> Ledger
    Merchant[Merchant workspace] --> Ledger
    subgraph XL[X Layer mainnet]
        Ledger[LastDrop ledger] --> Adapter[Policy adapter]
        Adapter --> Circuit["TapeOut processor #180 / circuit 24"]
        Ledger --> USDC[Native USDC settlement]
    end
```

The Vite application reads public state through Viem and uses an injected wallet for authorized writes. The browser demo replays verified historical events without a wallet. The ledger preserves issuance lineage and conserves units across partial transfers and redemption. [Architecture](ARCHITECTURE.md)

## Use cases and business model

Customers can recover some prepaid value or help someone else use credits before expiry. Independent coworking operators keep control of expiry and transfer rules, introduce new customers through eligible transfers, and can receive a resale fee. Merchant subscriptions and LastDrop transaction fees are proposed business models. The verified 0.045 USDC payout was the merchant’s fee.

Start with independent coworking and flexible workspace operators. Recruit small pilots through direct outreach, coworking communities and operator associations. Measure repeat package purchases, usage, transfers, and operator willingness to keep enabling portability.

Gift-card exchanges offer secondary resale, and coworking platforms manage packages. LastDrop combines merchant-authorized partial movement of previously used entitlements, inherited expiry and rules, and verifiable atomic settlement. [Competitive context](docs/MARKET-VALIDATION.md)

Coworking is the implemented release. Software usage packages and other prepaid services are potential extensions. A provider must participate and issue eligible credits. The release includes no refund mechanism or automatic portability for third-party balances.

## Local setup and verification

Use Node.js 24 or later and npm. Ordinary development requires no signing credentials.

```sh
npm ci
npm run dev
npm run build
```

Use [.env.example](.env.example) to configure public mainnet reads. The demo works without a configured wallet. For a local ledger with disposable test accounts, use `npm run rehearsal`.

```sh
npm exec -- playwright install chromium
npm run test:browser
npm run test:contracts
npm run test:fork
```

The npm scripts use the installed Foundry tools. The first build may download Solidity 0.8.28. Mainnet-fork tests use public RPC reads and synthetic fork balances. [Test and deployment notes](DEPLOYMENT.md)

## Security and limitations

The immutable ledger enforces authorization and conservation. A redemption records consumption of a credit on-chain. Physical delivery remains with the participating merchant. Source verification and reproducible tests are available. The contracts have no independent audit and the current release is designed for controlled verification. [Security details](SECURITY.md) · [Six verified rejection checks](docs/RELEASE-READINESS.md#security-evidence)

Licensed under [MIT](LICENSE). Contributors and project history are recorded in the [repository](https://github.com/julianahonour/lastdrop).
