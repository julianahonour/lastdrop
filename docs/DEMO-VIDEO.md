# LastDrop launch film

Proposed runtime is 120 seconds at 1080p and 30 fps. Use one professionally delivered, natural male voice in clear international English. Record the published site after owner review. Use captions and labels from the site, a restrained purchase transition and a single legible receipt zoom. The narration below is a recording draft.

| Time | On screen | Narration |
| --- | --- | --- |
| 0–5 | Homepage and animated settlement | Unused prepaid days? LastDrop lets you sell or gift coworking days you’ve already paid for. |
| 5–15 | Ten available days, then four redeemed | You bought ten days at a workspace. You used four. Then your plans changed. With LastDrop, the remaining six days can still be useful to someone. |
| 15–35 | Main guided replay from issue through offer | The operator sets the package terms when issuing it. Use the days you need, transfer three to another person, then offer the last three to a named buyer. Both recipients keep the original expiry. |
| 35–60 | Checkout and allocation, then OKLink receipt | Here is the controlled sale on X Layer. The buyer approved precisely 0.45 USDC. The same settlement transferred the three days, sent 0.405 to the seller, and paid the operator 0.045. The receipt records what moved and who was paid. |
| 60–80 | Switch to gift, then show recipient redemption | A transfer can also be a gift. The second package begins with five days. The holder gives away two, keeps three, and the recipient redeems one. No payment is involved. |
| 80–105 | Policy replay and mainnet adapter proof | The operator chooses how many days can move and how often. Try a zero-day transfer or a transfer bigger than the allowance. Both are rejected. For every valid transfer or sale, the ledger asks the deployed TapeOut circuit to evaluate the package limits and the remaining balance. |
| 105–120 | Cases and merchant workspace | Customers can recover value from unused days. Workspaces keep the limits they chose and can collect a resale fee. Open LastDrop and try these journeys without connecting a wallet. |

Capture the homepage, both guided cases, checkout, policy rejection, proof and the verified settlement receipt from the published site. Generate an original branded poster frame from the opening capture. Export an MP4 and WebVTT captions. Attach the final film only after the owner approves the site and narrator.

## Owner review preview

A 10.13-second preview was rendered from production checkpoint `8883ae0`. It uses actual 1920 × 1080 Chromium footage, one locally synthesized Kokoro Michael voice, normalized audio, caption overlays and an accompanying WebVTT file. Remotion produced 30 fps H.264 video and AAC audio. FFprobe checked the streams and FFmpeg decoded the full clip successfully.

The local review bundle lives in `~/hackathon-video-studio/renders/lastdrop-owner-review-8883ae0`. It contains the MP4, poster, editable Remotion composition, captions, source WebM and narration. Review the voice before recording the full film. The website's Watch demo action currently leads to the interactive replay. [Kokoro model card](https://huggingface.co/hexgrad/Kokoro-82M) · [Remotion guidance](https://www.remotion.dev/docs/agents/skills)

## Broader product opening

Open on the verified credit-flow replay and the LastDrop name while the narrator says, “Stop losing money on services you’ve already paid for but cannot use.” Explain eligible prepaid credits before introducing the controlled coworking case. Show the path from issued units to redemption, gift, resale and settlement. Close on merchant-defined terms, then X Layer ownership and USDC settlement and TapeOut’s implemented quantity and transfer checks. The closing action leads to the wallet-free walkthrough.
