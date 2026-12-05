# Decisions

- Use immutable merchant policies and service records. Updates are new policy IDs or new services.
- Use an issuance-wide transfer budget to prevent split bypasses.
- Use an on-chain redemption request instead of typed signatures for the first release. This supports smart wallets and provides visible cancellation and receipt evidence at the cost of a customer transaction.
- Use React/Vite and viem for a static SPA and direct reads. Use an ABI generated from the production Foundry artifact.
- Use a dedicated LastDrop NAND netlist registered on an existing compatible processor. Fork evidence identified TapeID as a working host at block 77680227.
- Use a contract pin for the processor runtime, expected beacon implementation and unchanged bytecode, exact netlist and circuit shape. Upgrades halt transfers until a new reviewed ledger can be deployed.
- Use the Circle-issued USDC address with exact sender and recipient balance deltas. There is no protocol fee.
- The controlled browser rehearsal uses a local deterministic policy implementation and local token. The X Layer fork test independently exercises the real processor.
