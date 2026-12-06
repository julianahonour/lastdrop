# LastDrop submission draft

**One-line pitch:** Recover value from prepaid coworking days you cannot use, under your workspace operator’s original rules.

LastDrop gives independent coworking operators a way to issue time-limited prepaid days. Customers use some days, then transfer or resell the unused quantity when the original policy allows it. The recipient gets the original expiry. Resale can route an optional merchant fee and seller proceeds in the same transaction.

[Product and acquisition plan](PRODUCT.md) · [Market evidence and differentiation](docs/MARKET-VALIDATION.md) · [Architecture](ARCHITECTURE.md) · [Security](SECURITY.md)

## Technical evidence

- Chain and payment asset: X Layer chain ID 196 with Circle native USDC. [Deployment details](DEPLOYMENT.md)
- Mainnet TapeOut processor #180: `0x7335a50819d44402e3D5E00239bBB80A13E7308F`.
- Circuit ID: 24 on X Layer mainnet. Circuit 21 was used in the selected processor fork rehearsal. [Registration and verification evidence](evidence/tapeout/mainnet-registration.json)
- Circuit specification: 65 pins and 495 NAND gates comparing requested units against the balance, a per-transfer cap and the available transfer budget. The immutable ledger requires a canonical allow bit plus its own access and accounting checks. [Specification and reproducibility](docs/TAPEOUT-INTEGRATION.md)
- X Layer ledger `0x57A7885A4E35449a08f257beEF27EC2501BcBc2d` and policy adapter `0x7b079bc7a4A4056B35Ba63d6331C9ED815cE3967` deployed at block 77797355. OKLink verified both sources. [Deployment and verification](DEPLOYMENT.md)
- Both official RPCs confirmed all 22 transactions. Three are infrastructure transactions. Batch 3 contains 18 ledger transactions and the USDC approval. [Receipt index and decoded events](evidence/tapeout/mainnet-release.json)
- [Production website](https://lastdrop-eosin.vercel.app) · [Interactive demo](https://lastdrop-eosin.vercel.app/demo) · [Verified cases](https://lastdrop-eosin.vercel.app/cases) · [Controlled activity](https://lastdrop-eosin.vercel.app/activity?through=77800872).
- Repository remote: [julianahonour/lastdrop](https://github.com/julianahonour/lastdrop). Public visibility and checkpoint availability must be confirmed.
- Final demo video awaits owner acceptance of the deployed website and narrator. [Narration and storyboard](docs/DEMO-VIDEO.md)

## Judge walkthrough

Open the homepage to see the historical settlement replay. Choose **Try interactive demo**, then **Start demo**, and follow the recorded resale steps. Use the receipt link to open the actual transaction. Open `/cases#recovery` for the ten-day issue, four-day redemption, three-day direct transfer and three-day restricted resale. The buyer paid 0.45 native USDC, the seller received 0.405 and the merchant received 0.045. The two recipient lots each held two days after redemption. Open `/cases#gift` for the five-day issue and two-day gift with no payment. The holder retained three days and the recipient retained one after redemption. Both issued packages conserved their units and their transferred lots inherited the original December 9 expiry and policy.

Open `/cases#protection` for successful policy-controlled actions and six mainnet read-only denials. Transfer and redemption after expiry were tested on a fork. Visit `/activity?through=77800872` for the controlled release receipts, `/passes/3` for the purchased pass and `/claim/1` for the completed offer. On `/proof`, inspect the deployed adapter, processor and circuit 24. The judge walkthrough requires no wallet.

The repository includes unit, fuzz, invariant, mainnet-fork and Playwright tests. The implementation has no independent audit. All demonstration wallets are controlled verification wallets. Merchant adoption and regulatory review remain open. [Security](SECURITY.md) · [Browser QA](docs/VISUAL-QA.md)

Third-party runtime packages are pinned in the lockfile. Original assets include an AI-generated coworking illustration and the LastDrop pass mark. Repository materials use the license preserved in [LICENSE](LICENSE). Reference implementations are credited in [the TapeOut notes](docs/TAPEOUT-INTEGRATION.md).

The organizer lists December 7, 2026 at 23:59 UTC, provisionally. Multiple submissions by one participant remain unconfirmed. Final demo production and submission await owner authorization. [Compliance and organizer links](MASTER-COMPLIANCE.md) · [Vercel release](docs/VERCEL.md) · [Video readiness](docs/VIDEO-READINESS.md)

[Desktop production screenshot](evidence/visual/production-home-desktop.png) · [Mobile production screenshot](evidence/visual/production-home-mobile.png) · [Verified recovery case screenshot](evidence/visual/production-verified-recovery.png)

The public artifact reports source checkpoint `8883ae0`. Four-viewport production acceptance and six local Playwright regressions passed. The short captioned single-narrator preview is available for owner review. The final film awaits site and voice approval. [Acceptance results](docs/VISUAL-QA.md) · [Preview and narration](docs/DEMO-VIDEO.md)
