# Build status

## Verified local and fork checkpoint

The initial product and fork checkpoint is `2be6ae8`, pushed to `origin/main`. The [release preflight](docs/MAINNET-PREFLIGHT.md) records the separately validated lower-cost processor, protocol recipients, exact unsigned calldata, an isolated native-USDC sale, and the core and optional funding envelopes.

- Phase 0: controlling directive preserved verbatim. Competition terms checked, multiple submissions unresolved. Market policy samples and competitor leads recorded. Public signed-free RPC reads verified Cerebr AND vectors at block 77680227.
- Phases 1–3: immutable entitlement packages, partial transfer, owner-authorized redemption and atomic exact-token resale implemented. Foundry local unit, fuzz and root conservation tests, plus real TapeOut fork gating and rollback checks.
- Phases 4–5: public tour, wallet, pass detail, merchant issuance, buyer link, redemption, activity and proof. Browser journey with three controlled wallets and desktop, tablet and mobile captures. The app uses React, Vite and viem.
- Phase 6: three controlled encrypted signers prepared and verified locally. Read-only X Layer preflight checked all three balances and the exact unsigned NAND mint and circuit registration calldata. Funding and broadcast require separate approval. The expanded 22-transaction fork rehearsal passed. Vercel static publishing configuration and public receipt views are prepared. The mainnet 495-NAND mint succeeded at block 77746514 and was cross-checked through both official RPCs. Circuit registration, ledger, controlled customer receipts and hosting remain pending.
- Phases 7–8: [submission draft](SUBMISSION.md) and testing guide prepared. Live owner acceptance, final demo and submission are pending.

Commands and evidence: [README](README.md) and [evidence](evidence). The block-pinned fork package is reproducible via `npm run test:fork`. Activity paginates confirmed receipts in 100-block windows. Ledger metrics and controlled cases are separately scoped. There is no hosted indexer, merchant pilot, customer validation or independent audit. Target exclusions and security trade-offs are in [DECISIONS.md](DECISIONS.md) and [SECURITY.md](SECURITY.md).

Resume at [DEPLOYMENT.md](DEPLOYMENT.md). Use the verified signers and get permission for the current mint and circuit registration estimate, ledger deployment, controlled demo transactions and hosting. Organizer confirmation is needed before assuming independent Revora and LastDrop submissions are eligible.
