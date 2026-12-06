# Deployment runbook

X Layer mainnet chain ID 196 uses OKB gas. Public RPC used here is `https://rpc.xlayer.tech`, with the [X Layer Explorer](https://www.okx.com/web3/explorer/xlayer). The production ledger only accepts Circle native USDC at `0xB6CEceAB302E2E4948951eE7843FC24E92933061`. [X Layer docs](https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/about-xlayer) · [Circle announcement](https://www.circle.com/blog/now-available-native-usdc-cctp-on-x-layer)

Use [the mainnet preflight](docs/MAINNET-PREFLIGHT.md) for the selected processor, live fee destinations, unsigned calldata and funding envelope.

## Complete release with resale

Open a separate interactive Ubuntu terminal on the owner machine and run:

```sh
cd /home/angela/projects/lastdrop && python3 scripts/prepare-release-signers.py
```

Enter the existing deployment passphrase at the hidden prompt and a distinct demo passphrase of at least 16 characters. The command verifies the deployment signature first, then verifies or creates the holder and buyer. Existing keystores are preserved. An encrypted demo keystore left without its address file can recover the address from a successful local signature without replacing the key.

Run `npm run contracts:abi` and `node scripts/prepare-mainnet-release.mjs` to print the complete unsigned sequence and funding status. The deployment wallet is also the controlled merchant. It receives OKB for deployment and merchant actions. The holder needs separate OKB for redemption, transfer and offer creation. The buyer needs separate OKB and 0.45 native USDC for redemption, approval and purchase. Funding only the deployment wallet leaves the other two unable to act. Direct funding avoids separate distribution transactions. Keep funding and approval separate from broadcasts.

The owner selected Vercel. Follow the [Vercel release runbook](docs/VERCEL.md) after separate publication approval.

## Owner approval required

- For WSL2, run `node scripts/create-signer-local.mjs --open-windows` from the repo to check Windows localhost forwarding and open the default browser. The loopback-only form expires after 30 minutes and closes after creating one encrypted signer. If Windows forwarding fails, run `./scripts/create-signer.sh` from an interactive Ubuntu terminal for Foundry’s hidden passphrase prompt. Both paths refuse to overwrite a signer and print only the resulting public address.
- Use a dedicated LastDrop EOA backed by an encrypted Foundry keystore or hardware wallet. Confirm chain ID 196, signer address and current account balance. Never export or log raw secret material.
- Run `LASTDROP_PROCESSOR=0x7335a50819d44402e3D5E00239bBB80A13E7308F node scripts/deployment-quote.mjs`. Review verified addresses, unsigned calldata and live price. The selected recorded quote is **0.00196 OKB** in mint and registration value, plus gas. No ERC-20 token is transferred or approved in those calls.
- After owner approval, mint exactly 495 NAND on the verified transistor contract, then submit `tapeout(bytes,uint32,uint32)` with the exact value and netlist. Before each broadcast re-read fees, simulate and estimate with the actual signer. Record the circuit ID from `TapedOut` and verify netlist hash and allow/deny reads.
- Rehearse and estimate `LastDrop(processor, circuitId)` using the actual ID and exact creation bytecode from the pinned Foundry build. This deployment sends zero value and uses no token approval. Confirm the new contract and policy adapter addresses, source verification and public reads.
- Publish the frontend with the verified ledger address and X Layer RPC only after publishing approval. Configure SPA fallback to `index.html`. Provide public URLs and smoke-test browser and wallet flows against deployed state.
- Request separate approval for issuance, redemption and split transactions and any scaled USDC example. Each test identity will need a deliberate, scoped budget. Record actual gas, receipts, token amounts, network, contract addresses and transaction hashes in the submission evidence.

No transactions in this runbook have been broadcast.

## Explorer input prepared

The standard JSON exports were checked with Solidity `0.8.28+commit.7893614a`, optimizer enabled with 200 runs, and only the two production source files. The command below prints the input locally. Substitute the actual ledger address only after deployment. The standalone policy adapter was created by the ledger constructor and uses its own constructor inputs.

```sh
forge verify-contract --compiler-version v0.8.28+commit.7893614a --show-standard-json-input "$LEDGER_ADDRESS" contracts/src/LastDrop.sol:LastDrop
```

## Verified mainnet ledger

X Layer mainnet block 77797355 contains the successful deployment of ledger `0x57A7885A4E35449a08f257beEF27EC2501BcBc2d` and policy adapter `0x7b079bc7a4A4056B35Ba63d6331C9ED815cE3967`. Both official RPCs matched creation calldata and deployed runtime against the pinned build. The adapter uses processor #180, circuit 24 and the registered 495-gate netlist. Its allow and deny calls passed. The ledger payment asset is native USDC.

OKLink returned `Pass - Verified` for both contracts using Foundry's OKLink verifier. [Ledger source](https://www.oklink.com/x-layer/address/0x57A7885A4E35449a08f257beEF27EC2501BcBc2d#contract) · [Adapter source](https://www.oklink.com/x-layer/address/0x7b079bc7a4A4056B35Ba63d6331C9ED815cE3967#contract) · [Dual-RPC evidence](evidence/tapeout/mainnet-ledger.json)

Batch 2 cost 0.000059135502956775 OKB. The cumulative release cost is 0.002053330984666549 OKB and the remaining approved envelope is 0.000446669015333451 OKB. Batch 3 requires separate approval.
