# Architecture

React and Vite serve a wallet-connected client and a public tour. Viem connects to the injected wallet and separately reads from the configured RPC. The ledger is authoritative. Public activity reads windows of 100 blocks to respect endpoint constraints. There is no indexer or persistence service.

```mermaid
flowchart LR
  Browser --> RPC
  Browser --> Wallet
  Wallet --> Ledger
  RPC --> Ledger
  Ledger --> Adapter
  Adapter --> Processor["TapeOut processor"]
  Ledger --> USDC["Native USDC"]
```

A wallet registers once and defines a service. Every package ID is an immutable version of the matching service's terms. Issuance creates a root lot. Each move creates a distinct child lot with the same policy and expiry and subtracts its units from the parent. The root-level transfer counter is shared across all descendants, so splitting never resets the cap.

A fixed-price offer records the seller, lot, exact units and price, expiry, and optional buyer restriction. It reserves no units. Filling revalidates the current lot and policy. Both payment legs and the movement complete atomically. Native USDC is the sole production asset. Merchant fees round down in basis points and are capped at 20%. The fee-bearing offer excludes the fee recipient as a buyer to preserve exact payment semantics.

Redemption authorizes one quantity on one lot via an on-chain owner transaction bounded by the original expiry and 24 hours. The interface requests a maximum one-hour window. Only the issuer can consume the request. Cancellation and execution are serialized by the ledger. The transaction and request storage bind authorization to chain and contract, with a monotonic ID and single-use state.

For each root, issued units equal redeemed plus outstanding, including expired but unconsumed units. This version has no service-unit cancellation. Outstanding across the root is original issuance less the root redemption total. Root state and package terms are available from the ledger independently of the UI.
