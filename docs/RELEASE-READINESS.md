# LastDrop release readiness

| Area | Classification | Evidence |
| --- | --- | --- |
| Event, sponsor tracks, capabilities and judging criteria | Complete and verified | [Organizer requirements](https://web3.okx.com/xlayer/build-x-series), [event record](../MASTER-COMPLIANCE.md), [TapeOut integration](TAPEOUT-INTEGRATION.md). |
| Documentation references | Complete and verified | [Kavren](https://github.com/lahdlahd/kavren) for verification and rejection evidence, [Kyma Pay](https://github.com/leeederek/kyma-pay) for payment flows and [Tanuki](https://github.com/AlexCheema/Tanuki) for architecture and deployment links. |
| Prize and multiple-entry eligibility | Blocked | Organizer rules do not establish whether the same entrant may submit Revora and LastDrop. Confirm with the organizer before relying on multiple-entry eligibility. Signed-out form access returned HTTP 401. |
| Problem, affected users, existing options and distinctive mechanism | Complete and verified | [Prepaid policies, survey and competitors](MARKET-VALIDATION.md). The survey estimates outstanding balances. Merchant-defined portability plus inherited rules and atomic settlement distinguishes LastDrop. |
| Direct customer and merchant demand | Missing | No completed pilots, independent adoption or willingness-to-pay evidence. |
| Target segment, benefits, repeat usage, acquisition, revenue and limitations | Complete but needs clearer documentation | [Product and go-to-market](../PRODUCT.md), [submission copy](../SUBMISSION.md). Subscriptions and platform fees are hypotheses. Recurring bundles and credit management drive proposed repeat use. The verified resale fee went to the merchant. |
| End-to-end implementation, ownership, expiry, TapeOut and native USDC | Complete and verified | [Receipt manifest](../evidence/tapeout/mainnet-release.json), [source and reproduction](TAPEOUT-INTEGRATION.md). The immutable authorization path requires a canonical TapeOut allow result and Solidity's independent checks. Removing TapeOut requires replacing that authorization mechanism. |
| Usability, animation, workspaces, no-wallet demo, responsiveness and accessibility | Complete and verified | [Product](https://lastdrop-eosin.vercel.app), [interactive demo](https://lastdrop-eosin.vercel.app/demo), [browser suite](../tests/journey.spec.ts), [visual QA](VISUAL-QA.md). The five-second pitch is prominent. No timed independent comprehension study was run. |
| README, screenshot, sponsors, judge flow, setup, architecture, receipts, limitations and submission copy | Complete and verified | [README](../README.md), [submission package](../SUBMISSION.md). |
| Narrated film and public playback | Complete and verified | [Watch demo](https://lastdrop-eosin.vercel.app/#watch), [approved storyboard](../video/final/STORYBOARD.md). |
| YouTube upload or other external video upload | Not applicable | The public website serves the approved MP4 directly. |

## Security evidence

Both official RPCs returned the following read-only rejections at the historical blocks shown. [Exact results and receipt manifest](../evidence/tapeout/mainnet-release.json) · [Reconciliation implementation](../scripts/verify-mainnet-release.mjs) · [Verified Cases](https://lastdrop-eosin.vercel.app/cases#protection)

| Attempt | Expected outcome and observed result | Enforcement |
| --- | --- | --- |
| Transfer more credits than are left | Refused with `PolicyDenied` at 77800795 | TapeOut balance comparison and Solidity balance check |
| Accept a restricted sale from another address | Refused with `Unauthorized` at 77800804 | Solidity named-buyer check |
| Transfer again after using the shared allowance | Refused with `PolicyDenied` at 77800821 | TapeOut compares usage to limit. Solidity checks the same root counters |
| Execute a closed redemption request again | Refused with `Invalid` at 77800835 | Solidity checks request closure |
| Transfer above the package cap | Refused with `PolicyDenied` at 77800848 | TapeOut cap comparison and Solidity cap check |
| Transfer zero units | Refused with `PolicyDenied` at 77800848 | TapeOut nonzero evaluation and Solidity quantity check |

The 22 successful receipts are broadcast mainnet transactions. The six rejections above are read-only calls. Expired transfer and redemption rejection were exercised on a fork. The interactive demo simulates the recorded journey without writes. The contracts have no independent audit. [Security scope](../SECURITY.md)
