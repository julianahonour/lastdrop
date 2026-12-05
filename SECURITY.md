# Security

The immutable ledger grants issue and redemption authority to the service's merchant, movement and offer authority to the lot holder, and offer acceptance to the chosen buyer or an eligible public buyer. There is no upgrade or confiscation authority in LastDrop. Redemption requires a current, unspent owner-created request, and validates current balance on execution. Unused entitlements remain outstanding after expiry and cannot move or be redeemed.

The protected move requires the canonical TapeOut allow bit and independent Solidity checks. Adapter identity is pinned and fails closed if evaluator implementation, policy netlist or expected dimensions change. TapeOut is governed externally. Protocol behavior or RPC availability can disrupt user access. An outage or policy-engine failure cannot authorize a transfer.

Settlement checks exact ERC-20 debits and credits and reverts any partial payment. On-chain offers can become stale because they reserve neither units nor transfer budget. Buyer allowance is a separate transaction and may remain if settlement fails. The UI requests the exact offer price. Native USDC has issuer-level controls and upgrade risk.

Merchant display names and service names are self-attested and public. No private data should be put in those fields. Pass and request link IDs reveal public contract state. The issuing wallet should validate booking and physical check-in separately before redeeming.

The controlled browser rehearsal uses unlocked local development wallets, isolated to loopback. There has been no independent audit. Pilot use should remain controlled until contract and legal reviews are complete.

## Public activity and cases

Activity reads the configured ledger on the configured network and uses a 12-block confirmation buffer on X Layer. It deduplicates canonical event coordinates, checks block hashes around reads, and groups each sale with its matching move. The confirmation buffer reduces reorganization risk. It does not guarantee finality and there is no independent indexer. The UI shows the scope of the totals. Past 2,000 blocks it shifts movement totals to the latest 100 confirmed blocks and reads cumulative issuance and redemption from up to 250 lots. Above the lot limit, lifetime balances show as unavailable.

Case manifests contain public hashes only. Browser validation confirms the ledger, successful canonical receipts, and common lot lineage when a root is specified. Fork receipts stay separately labeled. Render receives only the static build output and public configuration. The hosted application has no signing service or signer endpoints. LastDrop is not independently audited or approved for unrestricted customer deposits.
