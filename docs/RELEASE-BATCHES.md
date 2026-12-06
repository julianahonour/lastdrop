# Controlled mainnet release batches

The 495-NAND mint is complete. The remaining sequence is 21 transactions and is split into three separate approval scopes. Commands without `--execute` display the scope only. Run an execution command only after the owner approves that batch.

| Batch | Destination and payments | Maximum OKB | Private terminal input |
| --- | --- | ---: | --- |
| 1. Register | Processor `0x7335a50819d44402e3D5E00239bBB80A13E7308F`, pinned 495-gate `tapeout(bytes,65,1)`, 0.00130 OKB, no token approval | 0.0013360000018 | Deployment passphrase |
| 2. Deploy | Contract creation for LastDrop and its policy adapter, using the actual registration receipt ID, zero native value and no token approval | 0.0000660000033 | Deployment passphrase |
| 3. Journeys | 18 ledger calls and one exact 0.45 native USDC allowance to the verified ledger, zero native transaction value | 0.00027 across the three roles | Deployment passphrase and the shared holder/buyer demo passphrase |

Batch 1 simulations from the funded deployer estimated 1,659,187 gas at 20,000,001 wei per gas, or **0.001333183741659187 OKB** with registration value. Its signed gas ceiling is 1,800,000 and price ceiling 20,000,001 wei per gas. The predicted circuit ID can change with other processor activity. Only the receipt-derived ID is used. [Mint and live registration quote](../evidence/tapeout/mainnet-mint.json)

Batch 2's deterministic deployment constructor needs the confirmed ID. After deployment generate explorer input with the existing [deployment runbook](../DEPLOYMENT.md), using the actual ledger and internally deployed adapter addresses. The workflow reads each adapter's processor, circuit ID, payment asset, netlist hash and both allow/deny results.

For Batch 3, the operator cap is 0.00008 OKB, holder cap 0.00012 OKB, buyer cap 0.00007 OKB. The approval call goes to Circle's `0xB6CEceAB302E2E4948951eE7843FC24E92933061` native USDC with spender equal to the verified ledger and amount 450000 base units. The ledger records merchant and service setup, the ten-day package, issue, redemption of four, transfer of three, redemption of one directly transferred day, restricted resale of the remaining three, redemption of a purchased day, five-day package, five-day issuance, two-day gift, and redemption of one gifted day. Each request and corresponding redemption is a separate transaction. Full ordered purposes, values, destinations and receipt references appear in the [unsigned plan](../evidence/tapeout/mainnet-unsigned-release.json).

```sh
cd /home/angela/projects/lastdrop
node scripts/run-release-batch.mjs register --execute
# After separate deployment approval
node scripts/run-release-batch.mjs deploy --execute
# After separate customer-journey approval
node scripts/run-release-batch.mjs journeys --execute
```

No password or raw key enters arguments, logs, or files. The workflow uses a hidden terminal prompt once for each passphrase in the approved process, zeroes password and intermediate key buffers where accessible, drops signing-account references and exits the short-lived process. JavaScript signing internals can retain copies until process exit. Local encrypted files remain intact.

Each step simulates on both official RPCs, enforces exact actor nonce and caps, journals its expected public transaction hash before submission, and checks both receipts before proceeding. A resumed step accepts only its matching confirmed receipt and cannot resubmit. If the journaled transaction is missing or uncertain, inspect that hash first. Do not delete the journal or change signed parameters to work around a failed step. A batch that exceeds its offer/request deadline needs fresh review. Expiry rejection on mainnet can only be verified once an actual pass has expired. Fork simulation evidence is separate.

The batch commands write public summaries and the receipt-derived case manifest under the ignored keystore directory. Copy only reviewed public evidence into the repository. Keep keystore, passphrase and signer tooling out of the Vercel artifact.

The three signing batches passed a signed full rehearsal on the isolated X Layer fork at block 77680227 with the verified gas quote. There were 21 successful post-mint transactions. The registration-only test replayed the completed step without a second broadcast. The full run validated real TapeOut decisions, the ledger adapter, exact settlement, conservation and expiry inheritance. Synthetic buyer funding exists only on the fork. [Registration signing test](../evidence/tapeout/fork-batch-registration.json) · [Full signed fork evidence](../evidence/tapeout/fork-batch-signing.json)

## Batch 2 checkpoint after circuit registration

Circuit 24 was verified on both official X Layer RPCs. The deployment transaction is contract creation from the operator at nonce 2 with zero native value and constructor arguments `(0x7335a50819d44402e3D5E00239bBB80A13E7308F, 24)`. Both RPCs estimated 2,981,409 gas at 20,000,001 wei per gas, or 0.000059628182981409 OKB. The batch limit is 3,300,000 gas and 0.0000660000033 OKB. The predicted ledger and adapter addresses in the evidence are for preflight comparison. Use receipt-derived deployment metadata for production.

Reproduce the read-only checks with `node scripts/verify-mainnet-registration.mjs` before ledger deployment. After separate Batch 2 authorization, run `node scripts/run-release-batch.mjs deploy --execute` from the repository root and unlock the operator keystore through the hidden prompt. [Dual-RPC evidence](../evidence/tapeout/mainnet-registration.json)

## Batch 3 checkpoint after ledger deployment

The 19 customer-facing transactions passed on a localhost fork at block 77797522 using the deployed ledger, circuit 24 and the funded wallet state. The rehearsal used impersonation only on localhost. It verified conservation, inherited terms, the 0.45 USDC resale and the 0.405/0.045 USDC seller and merchant settlement. Eight read-only rejection checks passed, including transfer and redemption after expiry. The expiry fixture is outside the planned 19 transactions.

The fork used 0.000138749166937458 OKB at the refreshed gas price, below the existing 0.00027 OKB Batch 3 maximum. Both official RPCs confirmed each wallet covers its role cap. After separate Batch 3 approval, use `node scripts/run-release-batch.mjs journeys --execute` with the deployment and shared demo passphrases at the hidden prompts. [Fork rehearsal evidence](../evidence/tapeout/fork-mainnet-journeys.json)
