# Deployment runbook

X Layer mainnet chain ID 196 uses OKB gas. Public RPC used here is `https://rpc.xlayer.tech`, with the [X Layer Explorer](https://www.okx.com/web3/explorer/xlayer). The production ledger only accepts Circle native USDC at `0xB6CEceAB302E2E4948951eE7843FC24E92933061`. [X Layer docs](https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/about-xlayer) · [Circle announcement](https://www.circle.com/blog/now-available-native-usdc-cctp-on-x-layer)

Use [the mainnet preflight](docs/MAINNET-PREFLIGHT.md) for the selected processor, live fee destinations, unsigned calldata and funding envelope.

## Owner approval required

- For WSL2, run `node scripts/create-signer-local.mjs --open-windows` from the repo to check Windows localhost forwarding and open the default browser. The loopback-only form expires after 30 minutes and closes after creating one encrypted signer. If Windows forwarding fails, run `./scripts/create-signer.sh` from an interactive Ubuntu terminal for Foundry’s hidden passphrase prompt. Both paths refuse to overwrite a signer and print only the resulting public address.
- Use a dedicated LastDrop EOA backed by an encrypted Foundry keystore or hardware wallet. Confirm chain ID 196, signer address and current account balance. Never export or log raw secret material.
- Run `LASTDROP_PROCESSOR=0x7335a50819d44402e3D5E00239bBB80A13E7308F node scripts/deployment-quote.mjs`. Review verified addresses, unsigned calldata and live price. The selected recorded quote is **0.00196 OKB** in mint and registration value, plus gas. No ERC-20 token is transferred or approved in those calls.
- After owner approval, mint exactly 495 NAND on the verified transistor contract, then submit `tapeout(bytes,uint32,uint32)` with the exact value and netlist. Before each broadcast re-read fees, simulate and estimate with the actual signer. Record the circuit ID from `TapedOut` and verify netlist hash and allow/deny reads.
- Rehearse and estimate `LastDrop(processor, circuitId)` using the actual ID and exact creation bytecode from the pinned Foundry build. This deployment sends zero value and uses no token approval. Confirm the new contract and policy adapter addresses, source verification and public reads.
- Publish the frontend with the verified ledger address and X Layer RPC only after publishing approval. Configure SPA fallback to `index.html`. Provide public URLs and smoke-test browser and wallet flows against deployed state.
- Request separate approval for issuance, redemption and split transactions and any scaled USDC example. Each test identity will need a deliberate, scoped budget. Record actual gas, receipts, token amounts, network, contract addresses and transaction hashes in the submission evidence.

No transactions in this runbook have been broadcast.
