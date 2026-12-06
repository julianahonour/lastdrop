# X Layer release preflight

Prepared December 5, 2026. No spend, public broadcast or hosting charges occurred. The verified local and fork product checkpoint is commit `2be6ae8` on the configured GitHub remote.

## Selected release

Use TapeOut factory processor **#180, shangpeng** at `0x7335a50819d44402e3D5E00239bBB80A13E7308F`. Its transistor contract is `0xe45D5a9B01582204f597eB0BE44d6e0a335CA6db`. The release uses the exact LastDrop 65-input, 495-NAND netlist and keeps the ledger and adapter behavior identical to the TapeID rehearsal. The factory registered processor #180, and we checked the processor runtime and beacon implementation pins against chain state. Registration produced circuit **#21 in the fork**. The public ID must come from the eventual `TapedOut` receipt. [Selected unsigned calldata and chain reads](../evidence/tapeout/mainnet-selected-quote.json) · [Full fork test](../evidence/tapeout/fork-low-fee-180.txt) · [TapeOut deployment spec](https://github.com/TapeOutProtocol/TAPs/blob/main/TAPs/TAP-10.md)

X Layer is chain 196. The verified payment token is Circle native USDC, `0xB6CEceAB302E2E4948951eE7843FC24E92933061`, with six decimals. Core verification uses a free transfer and therefore no USDC approval or payment. [X Layer docs](https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/about-xlayer) · [Circle USDC deployment](https://www.circle.com/blog/now-available-native-usdc-cctp-on-x-layer)

## Where the fees go

| Item | TapeID #245 | Selected shangpeng #180 | Destination |
| --- | ---: | ---: | --- |
| NAND base price for 495 gates | 0.04950 OKB | 0 OKB | Processor creator's claimable balance on the transistor contract |
| Flat mint protocol fee | 0.00066 OKB | 0.00066 OKB | Claimable to TapeOut protocol wallet `0x571d447f4f24688eC35Ccf07f1D6993655F6aF15` |
| Circuit registration | 0.00130 OKB | 0.00130 OKB | Forwarded to TapeOut treasury `0xEBeceDeA36e598b64E17f8d519EB77441C539F76` |
| Total value before gas | **0.05146 OKB** | **0.00196 OKB** | Gas is paid separately |

TapeID’s quoted creator portion is 495 × 0.0001 OKB, accruing to `0xC9059E0F59F40920E5BD24307eaa4DeFd81Df145`. Processor #180’s configured creator is `0x17f2EeaaeE2fc8e1cF81cA2D3e61063f17B61B79` and accrues zero for these gates. The directly called mint and registration contracts route the fees. The fork asserted the creator and protocol accruals and the treasury’s native-balance increase. Latest quote evidence reads the actual per-contract getters and factory wallet. [TapeID alternative quote](../evidence/tapeout/mainnet-readonly-quote.json) · [TapeOut fee mechanics](https://github.com/NetLayerLabs/Cerebr/blob/main/TAPEOUT.md)

## Existing circuit investigation

Cerebr #1 is a 2-input AND and delegates the actual numeric policy to Solidity if reused. Tape Pool #1 has 12 inputs and a lending-specific 44-gate decision. It cannot accept LastDrop's current 65-bit input layout and was not shown to implement equivalent rules. An exact equivalent existing circuit was not identified. The registry read covered all 485 registered processors at the pinned block and shortlisted hosts by NAND availability and price. Posted prices alone do not prove mint compatibility. A newer, cheaper published-price candidate reverted with the legacy mint call. Processor #180 passed with the unchanged dedicated netlist, cutting the known registration value by **0.04950 OKB** without reducing the checks. [Processor scan](../evidence/tapeout/processor-scout.json) · [Tape Pool source](https://github.com/TapePool/TapePool-Dapp)

## Fork behavior

- Positive: the actual TapeOut evaluator allows 3 available days out of 6 under the original cap and budget. The ledger preserves the policy and expiry, and the recipient redeems one of the three.
- Negative: excess quantity, zero, disabled transfers, merchant cap and exhausted budget produce deny. The ledger rejects excess quantity before any units move.
- Failure: the actual processor rejects an unregistered circuit. The registered-circuit path is then fault-injected to return a malformed byte and to revert. In both cases the ledger rejects the action and the lot balance, lot count and shared transfer count stay unchanged.
- Independent wallet transactions on a pinned local fork cover mint, registration, deployment and the verification journey. Source verification is an explorer operation and carries no on-chain gas in this budget. [Foundry fork test](../evidence/tapeout/fork-low-fee-180.txt) · [Individual fork receipts](../evidence/tapeout/fork-release-receipts.json)

## Core funding estimate

Gas uses the observed `20,000,001 wei` quote on the X Layer RPC and actual per-transaction execution gas from the independent fork. The oracle returned zero for each sampled L1 fee. Re-estimate at the actual signer and transaction immediately before asking for broadcast approval.

| Stage | Gas units | Estimated OKB |
| --- | ---: | ---: |
| NAND mint and registration | 1,709,774 | 0.000034195481709774 |
| Deploy ledger and policy adapter | 2,956,775 | 0.000059135502956775 |
| Nine controlled verification transactions | 2,136,696 | 0.000042733922136696 |
| TapeOut value | | 0.001960000000000000 |
| **Estimated core total** | **6,803,245** | **0.002096064906803245** |

The exact **core funding envelope is 0.00230 OKB**, including **0.000203935093196755 OKB** reserve for fee changes, wallet distribution or a retry. Allocate **0.00220** to the deployer/controlled merchant, **0.00008** to the holder and **0.00002** to the recipient. This assumes those wallets are funded directly or from the reserve. It excludes exchange withdrawal fees, optional resale principal and separately authorized hosting. The ceiling is a budgeting choice and depends on re-quoting within the available balance.

## Optional 0.45 USDC verification sale

The same local fork used the actual native USDC contract. Synthetic USDC was funded through fork-only token setup, which is excluded from the mainnet transaction plan. The holder listed their three remaining days, the buyer approved exactly 0.45 USDC and accepted. The observed balance changes were 0.405 USDC to the seller and 0.045 USDC to the merchant, with three days moving under the same policy.

The three extra wallet transactions consumed 2,884,593 gas, or **0.000057691862884593 OKB** at the same quote. The combined estimate is **0.002153756769687838 OKB**, plus **0.45 USDC already held by the recipient**. The exact combined funding envelope is **0.00250 OKB** (deployer/merchant 0.00220, holder 0.00016, recipient 0.00014) plus 0.45 USDC. This includes **0.000346243230312162 OKB** reserve. Chain gas, price and token balance must be reconfirmed before requesting approval. [Sale receipts and verified settlement](../evidence/tapeout/fork-release-receipts.json)

## Outstanding preconditions

1. The hidden-input terminal workflow verified the deployment, holder and buyer signatures. The [unsigned plan](../evidence/tapeout/mainnet-unsigned-release.json) records the verified funding destinations. All three wallets held zero OKB and native USDC at block 77698785. The encrypted keystores remain Git-ignored.
2. Before broadcasting, authorize the signer budget and each actual transaction. Recheck live price and addresses, confirm the actual wallet chain and balance, simulate calldata and record estimates. Mint and registration use the unsigned calls already captured. Ledger deployment uses the actual registration receipt ID and pinned Foundry artifact.
3. Any on-chain USDC demonstration requires separate approval. Public hosting, explorer source verification, production smoke testing, organizer multiple-submission confirmation, final video and entry remain open.

The [15-step unsigned plan](../evidence/tapeout/mainnet-unsigned-release.json) records the refreshed chain price, fee split, individual wallet envelopes and transaction dependencies. Its core mint and registration have exact calldata. Later calldata requires actual receipt IDs, the ledger address, or deadlines. The price snapshot and measurements are estimates.

## Expanded approved-scope proposal

The 15-transaction rehearsal was extended to **22 successful fork transactions**, with two actions to redeem one purchased day and five to create, issue, gift, request and redeem a separate five-day entitlement. The 22 include the two TapeOut setup transactions and the ledger deployment. The release measurement excludes synthetic USDC mint setup and seven read-only rejection simulations. [Expanded receipt evidence](../evidence/tapeout/fork-expanded-receipts.json) · [Unsigned sequence](../evidence/tapeout/mainnet-unsigned-release.json)

- **Recovery.** Ten issued, four redeemed initially, three moved and three sold. The buyer paid 0.45 USDC, with 0.405 to the seller and 0.045 to the merchant. The original holder finished with zero, the recipient held two on each child, and six across the original issuance were redeemed. Both children retain the original package.
- **Gift.** A separate five-day package allows one transfer of up to two days and disables resale. The holder kept three, and the recipient received two and redeemed one under the original expiry.
- **Protection.** Successful fork moves reached the real evaluator. Seven read-only simulations rejected wrong buyer, insufficient balance, exhausted transfer budget, redemption replay, per-transfer cap, zero quantity and expiry. Mainnet expiry verification will require actual expired state. The release plan excludes broadcasts that are expected to revert.

At gas price `20,000,001 wei`, the expanded estimate is **0.002191962551598127 OKB**, including the unchanged 0.00196 OKB TapeOut fee. All three wallets had zero OKB and zero native USDC at block 77702111. No additional funding above the existing envelope or additional USDC is needed.

| Role | Public funding destination | Estimated OKB | Maximum allocation |
| --- | --- | ---: | ---: |
| Deployer and merchant | `0x2dFA9a152F2C9441e96Ed5307733F717E3165426` | 0.002071364265568213 | 0.00220 OKB |
| Holder and seller | `0x9F543006fe7F1E38af4117692768A21ff40C87d9` | 0.000084810784240539 | 0.00016 OKB |
| Buyer and recipient | `0x32d29D8aCFE73E66DB6Cb9F893900B5c45A56DA6` | 0.000035787501789375 | 0.00014 OKB + 0.45 native USDC |

Maximum envelope **0.00250 OKB + 0.45 native USDC**, with **0.000308037448401873 OKB** reserve. Recheck the credited balances and current fees before requesting separate broadcast approval. Stop on unexpected state or estimates.

## Shutdown recovery

Two official X Layer RPCs agreed at block 77743240. Each release signer had zero latest and pending nonces and the deployer held zero NAND. The three incoming OKB credits have successful receipts. The native balances were 0.00220 OKB (deployer), 0.00018 OKB (holder), and 0.00015 OKB (buyer). The buyer's exact Circle native USDC balance was zero. The funded OKB balances cover each role's estimate within the previously approved expenditure cap. [Recovery snapshot](../evidence/tapeout/mainnet-recovery.json)

The next unsigned action remains `mint(0,495)` on `0xe45D5a9B01582204f597eB0BE44d6e0a335CA6db` with nonce 0 and 0.00066 OKB value. Both official endpoints simulated it from the actual funded sender and estimated 90,119 gas at a quote of 20,000,001 wei per gas. Estimated total including mint value is 0.000661802380090119 OKB. Subsequent transactions require their receipt prerequisites and fresh checks.

Follow-up token reads at block 77743719 found zero native USDC and zero on both documented bridged USDC contracts for the buyer. Reconcile the original USDC funding receipt before repeating a transfer. This blocks resale settlement but does not block the first OKB-only mint.

## Approved mint and native USDC credit

Both official RPCs agreed at block 77745358 on balances of 0.00220 OKB for the deployer, 0.00018 OKB for the holder, and 0.00015 OKB for the buyer. Buyer native USDC was 0.461324. The issued token and successful incoming receipt were independently checked at block 77745035. The release requires only 0.45 USDC and stays under the 0.00250 OKB spending cap. [Native USDC receipt](https://www.okx.com/web3/explorer/xlayer/tx/0x1a232ad5507dfb1adccc91a37221cb5908cf37348089b1b766a49a2526c8b195) · [Funding inventory](../evidence/tapeout/mainnet-recovery.json)

Owner approval covers the exact 495-NAND mint only. The interactive local signer flow checks live simulation, gas, both nonces, processor pins, fee and the recovered sender. The command records only the expected public transaction hash before any network submission. Use the journal to verify uncertain submissions before any repeat action.

## Confirmed mainnet mint

The approved 495-NAND transaction succeeded at block `77746514` and held the verified 495-NAND balance on both official RPCs. Native value was 0.00066 OKB. Execution used 83,611 gas at 20,000,001 wei per gas for actual total expenditure of **0.000661672220083611 OKB**. The overall release cap has **0.001838327779916389 OKB** remaining. [Mint receipt](https://www.okx.com/web3/explorer/xlayer/tx/0x652e3cd6d72fdb3372ed1b5b50617ab808f6d6583cf78d2050642ab598b3761d) · [Cross-RPC evidence](../evidence/tapeout/mainnet-mint.json)
