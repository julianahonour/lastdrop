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

1. The deployment wallet exists and is the controlled merchant. The separate owner-authorized local challenge and demo wallet verification are handled by the hidden-input terminal setup in the [deployment runbook](../DEPLOYMENT.md). Only confirmed public addresses are eligible for funding. Signer files are Git-ignored.
2. Before broadcasting, authorize the signer budget and each actual transaction. Recheck live price and addresses, confirm the actual wallet chain and balance, simulate calldata and record estimates. Mint and registration use the unsigned calls already captured. Ledger deployment uses the actual registration receipt ID and pinned Foundry artifact.
3. Any on-chain USDC demonstration requires separate approval. Public hosting, explorer source verification, production smoke testing, organizer multiple-submission confirmation, final video and entry remain open.

The [15-step unsigned plan](../evidence/tapeout/mainnet-unsigned-release.json) records the refreshed chain price, fee split, individual wallet envelopes and transaction dependencies. Its core mint and registration have exact calldata. Later calldata requires actual receipt IDs, the ledger address, or deadlines. The price snapshot and measurements are estimates.
