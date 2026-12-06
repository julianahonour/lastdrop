# TapeOut integration

## Reproduce the evidence

```sh
npm ci
XLAYER_BLOCK=77680227 node scripts/tapeout-probe.mjs
node scripts/policy-netlist.mjs --write
npm run test:fork
node scripts/deployment-quote.mjs
```

The probe uses mainnet read-only RPC and verifies the four vectors of Cerebr circuit 1. The dedicated LastDrop circuit was registered only in a Foundry fork at block **77680227**. It received ID **5** in the fork. The selected mainnet processor #180 now hosts LastDrop circuit #24. Both official RPCs confirmed its 495-gate netlist and allow and deny vectors. [Mainnet registration evidence](../evidence/tapeout/mainnet-registration.json) [Public RPC evidence](../evidence/tapeout/xlayer-cerebr-1.json) · [Fork output](../evidence/tapeout/fork-test.txt)

The public Cerebr circuit is a two-input AND using two NAND gates. Its inputs are packed low-bit first with 0x03 yielding 0x01 and 0x01 yielding 0x00. This verifies the real ABI independently. The LastDrop adapter calls the compatible TapeID processor **0xA93E807fAB41431827EBBa57443Fb687a95E2AA3** after creating the exact LastDrop netlist in the fork. The test checks quantity, cap, zero, disabled and exhausted-budget vectors and exercises ledger allow, denial and malformed response rollback. Processor failure is also covered in the local ledger tests.

## Exact circuit inputs

The adapter packs nine bytes. Each integer is unsigned little-endian with least-significant bit first. The 65th pin is transfer enablement. The final seven byte-padding bits are zero.

| Bytes | Source |
| --- | --- |
| 0–1 | Requested units, Solidity uint16 from the actual action |
| 2–3 | Current balance, Solidity uint16 from the source lot |
| 4 | Transfer count consumed across the root, uint8 |
| 5 | Immutable root transfer limit, uint8 |
| 6–7 | Immutable maximum units per transfer, uint16 |
| 8 | Immutable transfer enablement, bool |

The circuit outputs 0x01 if transfers are enabled, quantity is positive and within balance and cap, and used count is strictly below the limit. Any other canonical bit is denial. A malformed response or revert aborts the entire action. Illustrative packed input for three of six with a cap of six and zero of two moves used is `0x030006000002060001`. An excessive request of seven is `0x070006000002060001` and is denied.

Flat combinational NAND encoding uses opcode 0x00 followed by two big-endian 24-bit wire indices. Signals 0 and 1 are constants, then inputs, then gates. The last output signal is the allow bit. The generator emits 495 gates and a fixed Keccak hash. Solidity gates authorization, also enforcing ownership, positive quantity, available balance, cap, transfer count and timestamp separately. The adapter calls `eval(uint256,bytes)` read-only and pins the processor runtime hash, the deployed beacon's implementation and code hash, circuit dimensions and hash of the full netlist on every protected action. The constructor confirms factory membership and X Layer chain ID. The exact proxy runtime binds its known beacon. A beacon upgrade can halt transfers. Lower-level protocol immutability is not assumed.

## Implementation history and economics

Cerebr is at its NAND supply cap at the fork block. The legacy factory creation ABI reverted against the factory's newer implementation. A newer processor with lower posted fees reverted in rehearsal. TapeID succeeded after testing minting with a controlled EOA because the test contract lacked the ERC-1155 receiver interface. The fork output contains the measured cost of successful registration and transfer.

The public deployment uses the compatible existing processor and requires purchasing 495 NAND and paying its registration fee. No account opening or processor purchase is required for this path. Read-only checked address, source code identity, fee, supply, asset decimals and unsigned calldata are recorded in [the preflight quote](../evidence/tapeout/mainnet-readonly-quote.json).

Research references include [Cerebr's protocol notes](https://github.com/NetLayerLabs/Cerebr/blob/main/TAPEOUT.md), [OpenGate](https://github.com/KAMEVETRICS/opengate), [Forgeout](https://github.com/davieslennox0/tapeout-forge), [Once](https://github.com/niohe-x/Once-xlayer), [TapeScope](https://github.com/Tiannuryadins/tapescope), and [TapeOut](https://tapeout.net/). No reference implementation code was copied into the contract or circuit generator.
