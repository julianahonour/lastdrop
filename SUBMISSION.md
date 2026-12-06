# LastDrop submission draft

**One-line pitch:** Recover value from prepaid coworking days you cannot use, under your workspace operator’s original rules.

LastDrop gives independent coworking operators a way to issue time-limited prepaid days. Customers use some days, then transfer or resell the unused quantity when the original policy allows it. The recipient gets the original expiry. Resale can route an optional merchant fee and seller proceeds in the same transaction.

[Product and acquisition plan](PRODUCT.md) · [Market evidence and differentiation](docs/MARKET-VALIDATION.md) · [Architecture](ARCHITECTURE.md) · [Security](SECURITY.md)

## Technical evidence

- Chain and payment asset: X Layer chain ID 196 with Circle native USDC. [Deployment details](DEPLOYMENT.md)
- Selected processor verified on a fork: `0x7335a50819d44402e3D5E00239bBB80A13E7308F`.
- Circuit ID: 24 on X Layer mainnet. Circuit 21 was used in the selected processor fork rehearsal. [Registration and verification evidence](evidence/tapeout/mainnet-registration.json)
- Circuit specification: 65 pins and 495 NAND gates comparing requested units against the balance, a per-transfer cap and the available transfer budget. The immutable ledger requires a canonical allow bit plus its own access and accounting checks. [Specification and reproducibility](docs/TAPEOUT-INTEGRATION.md)
- X Layer ledger `0x57A7885A4E35449a08f257beEF27EC2501BcBc2d` and policy adapter `0x7b079bc7a4A4056B35Ba63d6331C9ED815cE3967` deployed at block 77797355. [Creation receipt and bytecode evidence](evidence/tapeout/mainnet-ledger.json). Customer journey receipts await Batch 3. The complete release includes a controlled 0.45 native USDC purchase with a 10% merchant fee, with all receipt and balance checks defined in the [deployment runbook](DEPLOYMENT.md).
- Public checks available now: deployed Cerebr AND evaluation used to establish the ABI, plus LastDrop-policy fork logs. [RPC evidence](evidence/tapeout/xlayer-cerebr-1.json) · [Fork evidence](evidence/tapeout/fork-test.txt)
- Product URL: pending authorized hosting.
- Repository remote: [julianahonour/lastdrop](https://github.com/julianahonour/lastdrop). Public visibility and checkpoint availability must be confirmed.
- Demo video: pending owner approval and real deployment evidence.

## Judge walkthrough

Start with the no-wallet tour and change the number of days in the preview. Inspect `/proof` for public Circuit #1 outputs and the distinct LastDrop authorization proof. Use the [local walkthrough](README.md) to run the controlled issuer, holder and recipient journey. [Desktop](evidence/visual/landing-desktop.png) · [Tablet](evidence/visual/landing-tablet.png) · [Mobile](evidence/visual/landing-mobile.png)

The repository includes unit, fuzz, invariant and X Layer fork tests with 3-of-6 partial transfer. Browser coverage exercises controlled issuance, consumption, transfer and redemption plus responsive and keyboard checks. The implementation has no independent audit. Resale is verified in the local browser rehearsal and with synthetic native USDC on the isolated X Layer fork. Public activity requires a deployed ledger. Merchant adoption and regulatory review remain open.

Third-party runtime packages are pinned in the lockfile. Original assets include an AI-generated coworking illustration and the LastDrop pass mark. Repository materials use the license preserved in [LICENSE](LICENSE). Reference implementations are credited in [the TapeOut notes](docs/TAPEOUT-INTEGRATION.md).

Before finalizing, confirm organizer rules and multiple-entry eligibility, authorize deployment and the final demo, and fill all pending fields with independently inspectable evidence.

[Desktop preview](evidence/visual/landing-desktop.png) · [Laptop preview](evidence/visual/landing-laptop.png) · [Tablet preview](evidence/visual/landing-tablet.png) · [Mobile preview](evidence/visual/landing-mobile.png) · [Video readiness](docs/VIDEO-READINESS.md)

The expanded [22-step fork rehearsal](evidence/tapeout/fork-expanded-receipts.json) covers prepaid recovery, a separate no-payment gift and merchant policy protection. Public exploration includes `/cases`, `/activity` and `/proof`. Mainnet samples and the Vercel URL remain pending. [Vercel release](docs/VERCEL.md)

Mainnet NAND preparation succeeded at X Layer block 77746514. This is a TapeOut setup receipt. Registration and application receipts remain pending. [Verified mint](evidence/tapeout/mainnet-mint.json)

## Current release evidence

Confirmed mainnet stages are the NAND mint, circuit 24 registration and ledger deployment. Both contract sources passed OKLink verification. The three customer cases, including the 0.405/0.045 USDC split, remain verified on a fork. At the mainnet recovery checkpoint there were no customer ledger logs. [Mainnet receipt index](evidence/tapeout/mainnet-batch3-recovery.json) · [Fork cases](evidence/tapeout/fork-mainnet-journeys.json) · [Browser QA](docs/VISUAL-QA.md) · [Vercel configuration](docs/VERCEL.md)
