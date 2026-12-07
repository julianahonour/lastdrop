# Build status

## Verified local and fork checkpoint

The initial product and fork checkpoint is `2be6ae8`, pushed to `origin/main`. The [release preflight](docs/MAINNET-PREFLIGHT.md) records the separately validated lower-cost processor, protocol recipients, exact unsigned calldata, an isolated native-USDC sale, and the core and optional funding envelopes.

- Phase 0: controlling directive preserved verbatim. Competition terms checked, multiple submissions unresolved. Market policy samples and competitor leads recorded. Public signed-free RPC reads verified Cerebr AND vectors at block 77680227.
- Phases 1–3: immutable entitlement packages, partial transfer, owner-authorized redemption and atomic exact-token resale implemented. Foundry local unit, fuzz and root conservation tests, plus real TapeOut fork gating and rollback checks.
- Phases 4–5: public tour, wallet, pass detail, merchant issuance, buyer link, redemption, activity and proof. Browser journey with three controlled wallets and desktop, tablet and mobile captures. The app uses React, Vite and viem.
- Phase 6: three controlled encrypted signers prepared and verified locally. Read-only X Layer preflight checked all three balances and the exact unsigned NAND mint and circuit registration calldata. Funding and broadcast require separate approval. The expanded 22-transaction fork rehearsal passed. Vercel static publishing configuration and public receipt views are prepared. The mainnet 495-NAND mint succeeded at block 77746514 and was cross-checked through both official RPCs. Circuit registration, ledger, controlled customer receipts and hosting remain pending.
- Phases 7–8: [submission draft](SUBMISSION.md) and testing guide prepared. The accepted film and application are published. Competition submission remains pending.

Commands and evidence: [README](README.md) and [evidence](evidence). The block-pinned fork package is reproducible via `npm run test:fork`. Activity paginates confirmed receipts in 100-block windows. Ledger metrics and controlled cases are separately scoped. There is no hosted indexer, merchant pilot, customer validation or independent audit. Target exclusions and security trade-offs are in [DECISIONS.md](DECISIONS.md) and [SECURITY.md](SECURITY.md).

Resume at [DEPLOYMENT.md](DEPLOYMENT.md). Use the verified signers and get permission for the current mint and circuit registration estimate, ledger deployment, controlled demo transactions and hosting. Organizer confirmation is needed before assuming independent Revora and LastDrop submissions are eligible.

## Mainnet circuit checkpoint

X Layer mainnet circuit 24 is registered on processor #180. Both official RPCs verified the successful receipt at block 77796449, the 495-NAND burn, the registered netlist and allow and deny outputs. Mint and registration cost 0.001994195481709774 OKB combined.

Both RPCs simulated ledger creation with circuit 24 at 2,981,409 gas. Batch 2 and Batch 3 await separate approval. Vercel production configuration awaits the ledger receipt and publication approval. [Verification evidence](evidence/tapeout/mainnet-registration.json)

## Mainnet ledger checkpoint

Ledger and policy adapter deployed at X Layer block 77797355. Both official RPCs verified receipt, bytecode, circuit configuration, allow and deny results, native USDC configuration and per-wallet balances. OKLink verified both Solidity sources. Vercel has the receipt-derived ledger address and deployment block. Mainnet customer transactions and site publication await separate approvals. [Ledger evidence](evidence/tapeout/mainnet-ledger.json)

## Batch 3 recovery checkpoint

At X Layer block 77798279 both official RPCs confirmed exactly three successful release transactions. No ledger logs were found from deployment through that block. The operator, seller and buyer latest and pending nonces were 3, 0 and 0, and balances were unchanged from Batch 2. The checkout contained no Batch 3 journal or summary. The first merchant registration call estimated at 47,660 gas on both RPCs. The held balance and the existing approval cover the planned batch. Capture the signing terminal's public output before diagnosing any local failure. [Receipt and recovery evidence](evidence/tapeout/mainnet-batch3-recovery.json)

## Complete mainnet release

Both official X Layer RPCs verified 22 receipts, ending at block 77800872. Batch 3 accounted for 19 transactions, including the native USDC approval. Cumulative cost was 0.002192080151604007 OKB. Receipt transfers and balances confirmed the 0.45 USDC payment, 0.405 seller proceeds and 0.045 merchant fee. The two issue roots conserve 15 days, with seven redeemed and eight outstanding. Six rejection simulations passed on mainnet. Expiry rejections remain fork evidence. [Receipt index](evidence/tapeout/mainnet-release.json)

## Fintech frontend and public production

Redesign resumed from Git checkpoint `6e2d4e3` and preserved the verified 22-transaction release. The published static artifact is based on `8883ae0` in the Vercel Hobby project. It includes the actual receipt manifest, the complete archived ledger interval and a wallet-free demo. The recovery replay follows the recorded direct redemption before resale. The six local browser regression tests passed. Final video and entry submission await approval. [Production](https://lastdrop-eosin.vercel.app) · [Interactive demo](https://lastdrop-eosin.vercel.app/demo) · [Mainnet evidence](evidence/tapeout/mainnet-release.json)

## Production release

The accepted redesign and 2:33 film are live on the public Vercel alias at artifact source `de2f476`. The previous production release used `8883ae0`. The signed-out production tests passed at four viewport widths, and the published video matched the approved web export. The wallet-free receipt verifier checked all 22 transactions and the native USDC split against both official RPCs. [Readiness and limitations](docs/RELEASE-READINESS.md) · [Production](https://lastdrop-eosin.vercel.app) · [Watch demo](https://lastdrop-eosin.vercel.app/#watch)
