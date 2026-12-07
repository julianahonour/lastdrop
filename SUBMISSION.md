# LastDrop submission package

**One-line pitch:** Stop losing money on services you have already paid for but cannot use.

Make prepaid service credits portable before they become worthless. Participating businesses issue eligible prepaid credits that customers can use, gift or resell. Recipients inherit the original expiry and conditions. Coworking is the verified use case. Resale settles seller proceeds and the configured merchant fee atomically.

[Product and acquisition plan](PRODUCT.md) · [Market evidence and differentiation](docs/MARKET-VALIDATION.md) · [Architecture](ARCHITECTURE.md) · [Security](SECURITY.md)

## Technical evidence

- Chain and payment asset: X Layer chain ID 196 with Circle native USDC. [Deployment details](DEPLOYMENT.md)
- Mainnet TapeOut processor #180: `0x7335a50819d44402e3D5E00239bBB80A13E7308F`.
- Circuit ID: 24 on X Layer mainnet. Circuit 21 was used in the selected processor fork rehearsal. [Registration and verification evidence](evidence/tapeout/mainnet-registration.json)
- Circuit specification: 65 pins and 495 NAND gates comparing requested units against the balance, a per-transfer cap and the available transfer budget. The immutable ledger requires a canonical allow bit plus its own access and accounting checks. [Specification and reproducibility](docs/TAPEOUT-INTEGRATION.md)
- X Layer ledger `0x57A7885A4E35449a08f257beEF27EC2501BcBc2d` and policy adapter `0x7b079bc7a4A4056B35Ba63d6331C9ED815cE3967` deployed at block 77797355. OKLink verified both sources. [Deployment and verification](DEPLOYMENT.md)
- Both official RPCs confirmed all 22 transactions. Three are infrastructure transactions. Batch 3 contains 18 ledger transactions and the USDC approval. [Receipt index and decoded events](evidence/tapeout/mainnet-release.json)
- [Production website](https://lastdrop-eosin.vercel.app) · [Interactive demo](https://lastdrop-eosin.vercel.app/demo) · [Verified cases](https://lastdrop-eosin.vercel.app/cases) · [Controlled activity](https://lastdrop-eosin.vercel.app/activity?through=77800872).
- Public repository: [julianahonour/lastdrop](https://github.com/julianahonour/lastdrop).
- The eight-scene captioned demonstration runs 2:33. [Watch demo](https://lastdrop-eosin.vercel.app/#watch) · [Direct video MP4](https://lastdrop-eosin.vercel.app/lastdrop-demo.mp4) · [Storyboard and composition](video/final/STORYBOARD.md)

## Judge walkthrough

Open the homepage to see the historical settlement replay. Choose **Try interactive demo**, then **Start demo**, and follow the recorded resale steps. Use the receipt link to open the actual transaction. Open `/cases#recovery` for the ten-day issue, four-day redemption, three-day direct transfer and three-day restricted resale. The buyer paid 0.45 native USDC, the seller received 0.405 and the merchant received 0.045. The two recipient lots each held two days after redemption. Open `/cases#gift` for the five-day issue and two-day gift with no payment. The holder retained three days and the recipient retained one after redemption. Both issued packages conserved their units and their transferred lots inherited the original December 9 expiry and policy.

Open `/cases#protection` for successful policy-controlled actions and six mainnet read-only denials. Transfer and redemption after expiry were tested on a fork. Visit `/activity?through=77800872` for the controlled release receipts, `/passes/3` for the purchased pass and `/claim/1` for the completed offer. On `/proof`, inspect the deployed adapter, processor and circuit 24. The judge walkthrough requires no wallet.

The repository includes unit, fuzz, invariant, mainnet-fork and Playwright tests. The implementation has no independent audit. All demonstration wallets are controlled verification wallets. Merchant adoption and regulatory review remain open. [Security](SECURITY.md) · [Browser QA](docs/VISUAL-QA.md)

Third-party runtime packages are pinned in the lockfile. Original assets include an AI-generated coworking illustration and the LastDrop pass mark. Repository materials use the license preserved in [LICENSE](LICENSE). Reference implementations are credited in [the TapeOut notes](docs/TAPEOUT-INTEGRATION.md).

The organizer lists December 7, 2026 at 23:59 UTC, provisionally. Multiple submissions by one participant remain unconfirmed. Submission remains pending. The form returned HTTP 401 during a signed-out check on December 7. [Compliance and organizer links](MASTER-COMPLIANCE.md) · [Vercel release](docs/VERCEL.md) · [Video readiness](docs/VIDEO-READINESS.md)

[Desktop production screenshot](evidence/visual/production-home-desktop.png) · [Mobile production screenshot](evidence/visual/production-home-mobile.png) · [Verified recovery case screenshot](evidence/visual/production-verified-recovery.png)

The public artifact reports source checkpoint `de2f476`. Four-viewport production acceptance and six local Playwright regressions passed. The redesigned player and the separate interactive demo passed Chromium checks at 1440, 1280, 768 and 390 pixels. [Acceptance results](docs/VISUAL-QA.md) · [Film and narration](video/final/README.md)


## Evidence and commercial launch

Bankrate estimated about $27 billion in outstanding unused U.S. gift cards, vouchers and store credits in September 2024. The same survey found 43% of U.S. adults held an unused balance. alt.f publishes a separate example of coworking credit expiry without rollover and restrictions on transfers between companies. [Bankrate release](https://www.bankrate.com/f/102997/x/c53caa68d4/gift-card-survey-press-release.pdf) · [alt.f policy](https://products.altfcoworking.com/policies/on-the-go)

Begin with independent coworking operators and flexible workspace providers. Recruit limited pilots through direct outreach, communities and associations. Test whether customers buy packages repeatedly and use gifting, resale or redemption under their provider’s rules. Merchant subscriptions and platform transaction fees are proposed. The controlled release’s 0.045 USDC fee went to the merchant. [Verified receipts](evidence/tapeout/mainnet-release.json) · [Eight-scene film](video/final/STORYBOARD.md)

Use the public product, interactive demo, GitHub and proof links above in the organizer’s form. Keep the recorded film separate from the wallet-free demonstration. [Official submission form](https://forms.gle/EoDNbxQ65dev1wFd9)

## Manual submission fields

| Field | Copy this value |
| --- | --- |
| Project name | LastDrop |
| One-line pitch | Stop losing money on services you have already paid for but cannot use. |
| Website | https://lastdrop-eosin.vercel.app |
| Interactive demo | https://lastdrop-eosin.vercel.app/demo |
| Demonstration video | https://lastdrop-eosin.vercel.app/lastdrop-demo.mp4 |
| Repository | https://github.com/julianahonour/lastdrop |
| Technical proof | https://lastdrop-eosin.vercel.app/proof |
| Processor and circuit | 0x7335a50819d44402e3D5E00239bBB80A13E7308F, circuit 24 |
| Mainnet settlement | https://www.oklink.com/x-layer/evm/tx/0xf3f963f459d1c13128d2aecfcf2b967758834e9deb056ca0ea3344455c3b9930 |

Use the descriptive sections above for the product, market, implementation and commercial fields. Complete entrant-specific details and confirm eligibility directly in the organizer's form. If the form prompts for authentication, sign in to the appropriate Google account and check again. A signed-out HTTP 401 does not establish the submission window or the required permissions.
