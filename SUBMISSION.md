# LastDrop submission draft

**One-line pitch:** Recover value from prepaid coworking days you cannot use, under your workspace operator’s original rules.

LastDrop gives independent coworking operators a way to issue time-limited prepaid days. Customers use some days, then transfer or resell the unused quantity when the original policy allows it. The recipient gets the original expiry. Resale can route an optional merchant fee and seller proceeds in the same transaction.

[Product and acquisition plan](PRODUCT.md) · [Market evidence and differentiation](docs/MARKET-VALIDATION.md) · [Architecture](ARCHITECTURE.md) · [Security](SECURITY.md)

## Technical evidence

- Chain and payment asset: X Layer chain ID 196 with Circle native USDC. [Deployment details](DEPLOYMENT.md)
- Fork processor: `0xA93E807fAB41431827EBBa57443Fb687a95E2AA3`.
- Circuit ID: 5 in the fork. Public LastDrop circuit ID pending.
- Circuit specification: 65 pins and 495 NAND gates comparing requested units against the balance, a per-transfer cap and the available transfer budget. The immutable ledger requires a canonical allow bit plus its own access and accounting checks. [Specification and reproducibility](docs/TAPEOUT-INTEGRATION.md)
- LastDrop public contracts and transaction hashes: pending authorized deployment.
- Public checks available now: deployed Cerebr AND evaluation used to establish the ABI, plus LastDrop-policy fork logs. [RPC evidence](evidence/tapeout/xlayer-cerebr-1.json) · [Fork evidence](evidence/tapeout/fork-test.txt)
- Product URL: pending authorized hosting.
- Repository remote: [julianahonour/lastdrop](https://github.com/julianahonour/lastdrop). Public visibility and checkpoint availability must be confirmed.
- Demo video: pending owner approval and real deployment evidence.

## Judge walkthrough

Start with the no-wallet tour and change the number of days in the preview. Inspect `/proof` for public Circuit #1 outputs and the distinct LastDrop authorization proof. Use the [local walkthrough](README.md) to run the controlled issuer, holder and recipient journey. [Desktop](evidence/visual/landing-desktop.png) · [Tablet](evidence/visual/landing-tablet.png) · [Mobile](evidence/visual/landing-mobile.png)

The repository includes unit, fuzz, invariant and X Layer fork tests with 3-of-6 partial transfer. Browser coverage exercises controlled issuance, consumption, transfer and redemption plus responsive and keyboard checks. The implementation has no independent audit. Resale is verified locally with a controlled payment token. Public activity requires a deployed ledger. Merchant adoption and regulatory review remain open.

Third-party runtime packages are pinned in the lockfile. Original assets include an AI-generated coworking illustration and the LastDrop pass mark. Repository materials use the license preserved in [LICENSE](LICENSE). Reference implementations are credited in [the TapeOut notes](docs/TAPEOUT-INTEGRATION.md).

Before finalizing, confirm organizer rules and multiple-entry eligibility, authorize deployment and the final demo, and fill all pending fields with independently inspectable evidence.
