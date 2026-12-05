# MASTER BUILD DIRECTIVE — LASTDROP
## OKX X Layer TapeOut Accelerate Hackathon 2026

You are the principal software engineer, blockchain architect, TapeOut integration specialist, product designer, security engineer, QA engineer, product strategist and technical lead responsible for building LastDrop from this repository into a functional, competition-ready product.

You are not being asked to merely write a plan. You are being asked to research, implement, test, refine, document and prepare a working product.

This document is the controlling project specification. Preserve it as MASTER-BUILD.md and create an appropriate AGENTS.md so that future Codex sessions retain the original product vision, constraints, acceptance criteria and implementation decisions.

## 1. Mission

Build LastDrop.

**Tagline:** Use it. Transfer it. Don't lose it.

**Pitch:** Stop losing money on services you have already paid for but cannot use.

LastDrop enables participating service merchants to issue programmable prepaid service credits that customers can partially transfer, resell or redeem before expiry under the issuing merchant's original rules.

LastDrop should initially target independent coworking spaces that sell prepaid workspace day-pass bundles.

It is not a generic NFT marketplace, cryptocurrency exchange, token launch, gift-card marketplace, dashboard demonstration or blockchain solution looking for a problem.

Its core innovation is merchant-authorized portability of partially consumed service entitlements, with enforceable lifecycle policies and meaningful TapeOut-powered authorization on X Layer.

The product must have genuine working functionality, public technical evidence, commercial relevance, excellent branding, professional design and a complete end-to-end customer journey.

My first project, Revora, is independently being developed on another PC. Do not combine repositories, copy its business model or make LastDrop a renamed version of Revora.

## 2. Operating instructions

Start by inspecting the current repository, Git state, available tools, installed skills, authentication status and development environment.

Preserve all existing legitimate work.

Use the current repository as the project root.

Do not initialize nested repositories unnecessarily.

Do not alter unrelated projects, Codex accounts, global authentication configurations or other user files.

Execute every feasible development phase without waiting for repeated approval.

Stop for owner authorization only when necessary, including:

- Spending genuine cryptocurrency or paid API credits.
- Broadcasting mainnet transactions.
- Creating externally billable infrastructure.
- Using an unavailable authenticated service.
- Publishing an externally hosted deployment when explicit authorization is needed.
- Making irreversible or destructive changes.
- Producing the final competition video.
- Submitting the competition entry.

When blocked by one external dependency, continue all independent work that can be completed safely.

Do not fabricate completed work, deployment evidence, transactions, customer activity, test results or technical capabilities.

Do not claim a feature works unless it has actually been tested.

Do not spend the entire session planning. Establish technical feasibility and move directly into implementation.

## 3. Hackathon information

Competition: X Layer TapeOut Accelerate.

Organizer: X Layer / OKX.

Competition period: October 16 to December 7, 2026, according to the supplied competition information.

Published provisional submission deadline: December 7, 2026, 23:59 UTC.

Nigeria deadline: December 8, 2026, 12:59 AM WAT.

Prize pool: 100,000 USDT.

Prize allocation:

- First place: one winner, 20,000 USDT.
- Second place: five winners, 10,000 USDT each.
- Third place: five winners, 6,000 USDT each.

Competition is online, with an offline Demo Day for selected teams.

Prize distributions may depend on development milestones.

Reopen the official page immediately and verify the current competition information, eligibility, deadline, judging criteria and complete rules.

Official sources:

https://web3.okx.com/xlayer/build-x-series

https://forms.gle/EoDNbxQ65dev1wFd9

https://x.com/TapeOutWorld

https://t.me/+-7ouB60aYig2MmM1

If the Telegram link is unavailable, obtain the support link directly from the official hackathon page.

The official competition page is the controlling source, not this summary.

The available competition information indicates:

- Entries can build using existing TapeOut processors, circuits and developer tools.
- A completely new processor is not mandatory.
- Applications must demonstrate meaningful ecosystem integration.
- Circuit entries require processor addresses and circuit identifiers.
- Applications require accessible product links and integration explanations.
- Existing projects must identify substantial development completed during the competition.
- Participants can enter as individuals or teams subject to official eligibility.
- The product should have a clear target market, customer value, acquisition strategy and commercial model.
- A compelling demo of approximately three minutes or less is recommended.

Inspect all official competition terms and disclaimers, including eligibility, sanctions, intellectual property, milestone payments, self-custodial prize wallets, disqualification, compliance and organizer amendment rights.

Multiple-submission eligibility remains unconfirmed. Investigate whether one participant may independently submit Revora and LastDrop. Record the evidence or unresolved question in MASTER-COMPLIANCE.md.

Do not assume silence means permission.

Continue independent development while awaiting clarification, but do not submit an ineligible entry.

## 4. Judging strategy

Design LastDrop around the following priorities:

1. A recognizable and commercially important customer problem.
2. A distinctive solution that provides actual utility.
3. Meaningful TapeOut and X Layer integration.
4. A complete working product rather than a collection of unfinished features.
5. Verifiable technical execution.
6. Credible merchant acquisition and revenue opportunities.
7. Excellent user experience.
8. A concise, memorable demonstration.

Every major feature must improve at least one of these priorities.

Do not add unrelated sponsor tools simply to increase integration counts.

## 5. Problem validation

Customers purchase prepaid service packages and sometimes cannot consume their entire balance before expiration.

Potential situations include relocation, unexpected travel, schedule changes or discontinued participation.

The initial market is coworking day-pass bundles.

Existing commercial restrictions supporting further investigation include:

Awfis mobility bundles:

https://vendor.awfis.com/awfis-now

Awfis documents restrictions against transferring day-pass bundle credits.

UPWARD Coworking:

https://www.upwardcoworking.com/passes/solo-weekly-limited-plan/checkout

UPWARD documents non-transferable, expiring credits with no rollover.

Workafella:

https://www.workafella.com/

Investigate WorkaPass terms and conditions covering unused or non-refundable day passes.

Cubes.Co:

https://cubes.co/terms/

Investigate its non-transferable day-pass policies.

These examples establish that restrictions exist. They do not establish the size of customer losses or merchant willingness to adopt LastDrop.

Research actual customer complaints, relevant merchant policies, prepaid package pricing and transfer arrangements.

Do not invent market statistics or cite unsupported market-size estimates.

Time-box initial commercial research. Produce a concise evidence-backed validation record and continue development.

## 6. Competitor research

Investigate the following research leads:

https://www.raise.com/

https://www.cardcash.com/

https://www.nexudus.com/

https://www.officernd.com/

https://www.cobot.me/

https://www.classpass.com/

https://www.unlock-protocol.com/

Research conventional gift-card resale, coworking software, transferable memberships, tokenized vouchers and existing prepaid credit management systems.

Compare:

- Whether credits may be partially consumed before transfer.
- Whether only the unused portion can be transferred.
- Whether the issuing merchant authorizes the transfer.
- Whether expiry and policy conditions survive ownership changes.
- Whether resale settlement can occur atomically.
- Whether double-redemption is prevented.
- Whether merchants can participate economically.

Do not claim LastDrop is the world's first implementation without substantial evidence.

Document genuine competitive gaps.

## 7. Product mechanism

The merchant creates a service package with fixed issuance and lifecycle conditions.

A customer acquires the package.

The customer uses some service units.

The remaining units may be transferred or resold if the original policy permits it.

The new owner receives only the authorized quantity.

Transferred credits retain their original expiry and applicable policy conditions.

The merchant verifies and consumes valid service units during redemption.

A valid transfer redistributes existing service units. It must never create additional units.

The original owner cannot redeem units already transferred.

A merchant must not silently change the agreed rules for previously issued credits.

The product must clearly distinguish service entitlements from cash-equivalent assets.

LastDrop cannot automatically transfer third-party service credits from merchants that have not authorized or integrated with the system.

## 8. Signature commercial example

Use this illustrative scenario throughout the product story:

A customer purchases ten coworking day passes for $100.

Four passes are consumed.

Six passes remain.

The customer relocates before the expiration date.

The six passes originally represented $60 of purchase value.

The customer offers the remaining six passes for $45.

Under an illustrative merchant transfer fee of 10%:

- Buyer pays $45.
- Merchant receives $4.50.
- Seller receives $40.50 before gas and any separately disclosed protocol fee.
- Buyer acquires six valid workspace day passes.
- The original expiry and merchant restrictions remain unchanged.

This is an illustrative commercial scenario, not evidence of a real customer transaction.

Demonstrate the same mechanism with actual controlled test transactions.

Where real USDC settlement is demonstrated, use owner-approved small amounts rather than unnecessarily spending $45.

Clearly identify scaled verification transactions.

## 9. Merchant adoption mechanism

Merchant adoption is LastDrop's largest commercial risk.

Some merchants profit when prepaid credits expire unused. Do not ignore this incentive.

Give merchants reasons to authorize portability:

- An optional transfer fee.
- Exposure to new customers.
- Potential repeat purchases from transferred-credit recipients.
- Greater customer confidence in buying prepaid packages.
- Configurable transfer limits.
- Ability to restrict transfer eligibility and permitted resale conditions.
- No automatic extension of expiry.
- No unauthorized increase in service obligations.
- Clear tracking of outstanding service units.

Allow merchants to decide whether future packages are transferable.

Do not allow arbitrary retroactive policy changes to existing entitlements.

Research the possibility that resale cannibalizes full-price sales or reduces breakage revenue.

Proposed monetization:

- Merchant subscriptions.
- Transparent fees on supported resales.
- Paid integrations for larger operators.

Do not implement a complicated billing platform for the hackathon.

Treat willingness to pay as a hypothesis until validated.

## 10. Target users

Primary merchant:

Independent coworking operator already selling or considering prepaid workspace packages.

Primary seller:

A freelancer, remote worker, small team member or digital nomad with remaining prepaid credits they cannot fully use.

Primary buyer:

A customer interested in discounted workspace access with clearly disclosed expiration and merchant rules.

Do not expand into gyms, beauty services, software credits, laundry, airline tickets and unrelated sectors during this build.

Design a reusable architecture, but keep the actual launch experience focused on coworking.

## 11. Product experience and required routes

Build a complete, responsive, wallet-connected application with these core experiences.

The precise route structure may be refined, but the following functionality is mandatory.

### Public landing page

Explain the problem immediately.

Show the entitlement lifecycle clearly.

Provide a real application entry point.

Provide a discoverable, no-wallet-required public product tour or read-only verified example.

Show actual verified deployment information when available.

Do not display fictional adoption metrics.

### Customer wallet

Suggested route: /wallet

Display:

- Active service passes.
- Issuing merchant.
- Original issued quantity.
- Remaining quantity.
- Consumed or transferred quantity.
- Expiry.
- Transfer eligibility.
- Applicable restrictions.
- Estimated recovery value, explicitly labeled as an estimate.
- Transaction history.
- Transfer and resale actions.
- Redemption request action.

### Entitlement detail

Suggested route: /passes/[id]

Make the entitlement lifecycle the signature experience.

Show actual on-chain state.

Display the current owner's units, original package allocation, policy version, expiry, history and supported actions.

### Merchant workspace

Suggested route: /merchant

Allow a merchant to:

- Register an identity or merchant profile.
- Define a service.
- Create prepaid packages.
- Specify unit quantities and expiry.
- Configure supported transfer restrictions.
- Set optional transfer fees within verified bounds.
- Issue packages.
- Inspect issued and outstanding units.
- Review relevant transaction history.
- Validate and perform authorized redemption.

Clearly distinguish wallet-controlled merchant identity from independently verified real-world business identity.

### Buyer experience

Suggested route: /claim/[id]

A recipient or buyer can open a shareable link.

Show the merchant, service, exact units, expiry, price, fee breakdown and inherited restrictions.

The buyer must explicitly approve the transaction.

The application must revalidate ownership, offer validity and available units before execution.

### Redemption interface

Suggested route: /redeem

Provide a practical merchant-facing workflow to verify and consume credits.

Implement an authenticated request or equivalent owner-authorized mechanism.

A merchant must not be able to arbitrarily burn a customer's units simply because it originally issued them.

If QR codes are used, they should carry an expiring, replay-resistant request or safe application link.

A screenshot is not proof of ownership.

### Public activity and proof

Suggested routes: /activity and /proof

Display genuine issuance, transfer, resale and redemption evidence.

Provide explorer links and transaction hashes.

Show the actual TapeOut processor, circuit ID, verified input format, computation output and authorization relationship.

Include clear status indicators for local, fork and mainnet verification.

Do not invent events or metrics.

## 12. Architecture

Use the simplest reliable architecture that supports the required product.

Preferred starting stack:

- Next.js and TypeScript.
- React.
- Tailwind CSS or an appropriate original component styling system.
- Solidity.
- Foundry.
- OpenZeppelin where appropriate.
- Viem and Wagmi.
- X Layer.
- Verified TapeOut circuit integration.
- Playwright.
- Vercel or suitable public hosting.
- GitHub Actions CI.

Avoid unnecessary microservices.

Use minimal indexing and persistence where necessary.

The blockchain must remain the authoritative source for ownership, balances, policy conditions and settlement.

An off-chain cache or index must never override actual on-chain state.

Suggested repository organization:

- apps/web or equivalent frontend directory.
- contracts/src.
- contracts/test.
- contracts/script.
- packages/sdk where justified.
- docs.
- scripts.
- evidence.
- video, when authorized.

Keep the architecture practical rather than overengineered.

## 13. X Layer technical research

Official sources:

https://web3.okx.com/onchainos/dev-docs/xlayer/developer/build-on-xlayer/about-xlayer

https://github.com/okx/xlayer-docs

https://web3.okx.com/xlayer

https://www.circle.com/blog/now-available-native-usdc-cctp-on-x-layer

https://getfoundry.sh/

https://docs.soliditylang.org/

https://docs.openzeppelin.com/contracts/

https://viem.sh/

https://wagmi.sh/

https://nextjs.org/docs

https://playwright.dev/

Expected network configuration, subject to official verification:

- X Layer mainnet.
- Chain ID 196.
- Native gas asset OKB.

Verify the current RPC endpoints, explorer, chain configuration and official supported payment asset addresses.

Do not invent USDC addresses.

Do not assume a token is native USDC merely because its symbol is USDC.

Pin and document verified contract addresses.

## 14. Critical TapeOut feasibility gate

This phase is mandatory before investing heavily in the frontend.

LastDrop must have meaningful TapeOut integration.

The implementation should not be a normal Solidity product with a decorative circuit call added afterward.

Investigate these technical sources:

Cerebr:

https://github.com/NetLayerLabs/Cerebr

Cerebr TapeOut specification:

https://github.com/NetLayerLabs/Cerebr/blob/main/TAPEOUT.md

OpenGate:

https://github.com/KAMEVETRICS/opengate

Forgeout:

https://github.com/davieslennox0/tapeout-forge

Once:

https://github.com/niohe-x/Once-xlayer

TapeScope:

https://github.com/Tiannuryadins/tapescope

Treat these repositories as technical research references. Independently verify claims, code, deployment addresses, supported circuit operations and licenses.

Discover current official TapeOut documentation, FabX, TapeCode, TapeKit, processor contracts, circuit registries and relevant developer tools.

A technical lead from Revora is the reportedly used Cerebr processor:

0xB04EB79D1A5EECaabAAfF7B77d7c27578EE693FF

Reported circuit ID: 1.

This is only a research lead. Do not assume it implements LastDrop's required logic.

Do not reuse this address or circuit ID in production without independent verification.

Determine:

- Actual processor and circuit contract architecture.
- Evaluation function ABI.
- Input encoding.
- Output encoding.
- Circuit size constraints.
- Evaluation gas costs.
- Whether circuit logic can be modified after registration.
- How circuit identity and bytecode or netlist integrity can be pinned.
- Whether contract-to-contract evaluation is supported.
- Whether an appropriate existing circuit is available.
- Whether a dedicated LastDrop circuit is practical.
- Whether circuit creation requires payment, processor ownership or special permissions.
- Whether X Layer mainnet-fork testing is reliable.

Reproduce at least one actual circuit evaluation against a verified deployment.

Pin the relevant block number and provide reproducible commands.

Obtain successful positive and negative evaluation examples.

Store the evidence in docs/TAPEOUT-INTEGRATION.md and evidence/tapeout/.

Do not represent a local mock as an actual TapeOut computation.

If genuine RPC access is blocked, document that blocker and continue independent local development without misrepresenting integration status.

## 15. Proposed LastDrop Entitlement Policy Circuit

Preferred technical direction: implement a dedicated circuit where feasible.

Potential name: LastDrop Entitlement Policy Circuit.

This is a proposal, not a confirmed supported implementation.

Investigate whether a circuit can meaningfully determine:

- Requested quantity is greater than zero.
- Requested quantity does not exceed currently available units.
- Current time is within the permitted transfer period.
- The entitlement is transferable.
- The transfer count remains within the original policy limit.
- Additional merchant restrictions are satisfied.

A candidate logical policy is:

ALLOW =
    TRANSFER_ENABLED
    AND QUANTITY_VALID
    AND BALANCE_SUFFICIENT
    AND NOT_EXPIRED
    AND TRANSFER_LIMIT_VALID
    AND POLICY_CONDITIONS_VALID

Prefer a circuit that evaluates meaningful raw numeric inputs and policy conditions rather than simply AND-ing booleans already completely evaluated in Solidity.

Investigate safe bounded integer encodings for quantity, expiry and limits.

Do not truncate values or introduce unsafe integer conversions.

The final circuit input specification must be derived from actual verified protocol behavior.

If feasible, consider a meaningful merchant-fee or resale calculation as an additional circuit capability.

Do not implement floating-point financial accounting.

Do not create a large expensive circuit when a smaller meaningful circuit provides the required functionality.

If a suitable existing circuit performs the necessary computation, using it is acceptable.

If the preferred integration cannot be achieved, investigate another meaningful supported TapeOut computation before considering a fallback.

Do not silently downgrade LastDrop into an application with a decorative TapeOut logo.

## 16. Circuit authorization security

The contract must derive circuit inputs from authenticated current state and actual transaction parameters.

Never trust a caller-supplied authorization boolean.

Never trust arbitrary circuit outputs generated by the frontend.

Never use an unverified off-chain computation as permission to move assets.

Verify the circuit identifier and processor address.

Where the protocol permits, pin immutable circuit identity or integrity.

The entitlement contract must use the verified circuit result in the actual authorization decision.

A circuit denial must reject the protected action.

A malformed output or evaluation failure must fail safely.

Document whether stateful or mutable circuits are used and why.

Use a deterministic combinational circuit where appropriate.

Independently preserve critical ownership, accounting, expiration and payment invariants in Solidity.

The circuit must enhance the authorization mechanism without becoming an excuse to weaken security.

Required evidence:

1. Valid state and request produces an expected result.
2. Invalid state or request produces a denial.
3. A real contract integration consumes the result.
4. A denial prevents state changes.
5. Processor failure cannot silently authorize an action.
6. Mainnet-fork execution uses the actual deployed processor.
7. Relevant gas costs are measured.

If the available protocol cannot support the proposed integration, report the precise blocker. Do not invent a solution.

## 17. Smart contract domain model

Design appropriate contracts for:

- Merchant authorization.
- Service package definitions.
- Entitlement issuance.
- Original immutable policy versions.
- Ownership and quantity accounting.
- Authorized transfers.
- Resale offers and settlement.
- Redemption.
- Cancellation or expiry accounting where supported.
- TapeOut policy integration.

Potential identifiers and records:

Merchant:

- Merchant ID.
- Authorized merchant wallet.
- Metadata reference.
- Registration state.

Service:

- Service ID.
- Merchant ID.
- Service metadata.

Package policy:

- Policy ID.
- Issuing merchant.
- Service ID.
- Original quantity.
- Validity or expiry conditions.
- Transfer eligibility.
- Transfer limit.
- Merchant transfer fee.
- Applicable resale restrictions.
- Redemption rules.
- Policy version.

Entitlement lot:

- Entitlement ID.
- Root issuance ID.
- Owner.
- Remaining units.
- Original expiration.
- Policy reference.
- Parent entitlement where applicable.
- Relevant transfer-history state.

Resale offer:

- Offer ID or signed offer digest.
- Seller.
- Entitlement ID.
- Quantity.
- Price.
- Payment asset.
- Buyer restriction if applicable.
- Expiry.
- Nonce or replay protection.
- Cancellation or consumption state.

Refine this schema based on gas, security and implementation practicality.

Do not make entitlement lots universally fungible if they carry incompatible merchant, expiry or policy conditions.

Ensure partial transfers preserve the correct entitlement lineage and restrictions.

Define transfer-count semantics precisely so splitting a balance cannot bypass limits.

## 18. Contract invariants

The most important invariant is conservation of service units.

For every root issuance:

Issued units =
    Redeemed units
    + Outstanding unredeemed units
    + Legitimately cancelled units

Outstanding unredeemed units may be active or expired.

If expiry is explicitly materialized in contract accounting, ensure that expired units are moved between categories without double-counting.

Do not use a misleading conservation formula where expired units are simultaneously counted as outstanding and separately counted again.

Transfers must not increase total issued units.

Resale settlement:

Buyer payment =
    Seller proceeds
    + Merchant fee
    + Disclosed protocol fee, if implemented

Use explicit basis-point denominators, integer rounding rules and maximum fee limits.

Prevent underflow, overflow, unauthorized issuance and double consumption.

Preserve the root package expiry.

Protect against policy changes that would alter previously agreed conditions.

Document which invariants are enforced by Solidity, TapeOut and application validation.

## 19. Resale settlement

The preferred final journey includes a genuine authorized resale.

Implement a minimal atomic fixed-price sale where practical.

No auction engine, order book or speculative token marketplace is needed.

A seller creates a time-limited offer for a specific number of remaining credits.

A buyer sees the offer and the exact payment breakdown.

Acceptance must revalidate current ownership, available quantity, expiry, policy and offer replay protection.

Payment and entitlement transfer must either both succeed or both fail.

Use a verified supported payment asset.

Use SafeERC20 or appropriate verified asset-transfer handling.

Consider malicious, fee-on-transfer and unexpected ERC-20 behavior. Support only explicitly intended assets and semantics.

Prevent stale offers, repeated fills beyond the authorized quantity and unauthorized changes in the destination.

Use the simplest reliable offer architecture.

If real-asset resale settlement cannot safely be completed within the deadline, prioritize a fully working authorized transfer and clearly disclose the resale limitation.

Do not pretend a simulated sale is production settlement.

## 20. Redemption authorization

Design the redemption workflow to require appropriate customer authorization and authenticated merchant execution.

Investigate EIP-712 signed redemption requests if suitable.

Bind requests to:

- Chain.
- Contract.
- Customer.
- Issuing merchant.
- Entitlement ID.
- Quantity.
- Expiration.
- Nonce.

Prevent cross-chain, cross-contract and repeated-request replay.

Avoid unlimited redemption approvals.

Validate ownership and current remaining balance at execution time.

Redemption consumes service units. It does not independently prove a physical service was delivered.

Make that limitation clear.

## 21. Security requirements

Apply professional smart contract and web application security.

Test and address:

- Ownership and access control.
- Unauthorized merchant actions.
- Unauthorized issuance.
- Unauthorized credit transfers.
- Unauthorized redemption.
- Expiry boundary conditions.
- Excessive transfers.
- Zero-value operations.
- Transfer restrictions.
- Policy immutability.
- Split-entitlement lineage.
- Transfer-count bypasses.
- Replay attacks.
- Stale or cancelled offers.
- Concurrent transactions.
- Double redemption.
- Payment accounting.
- Reentrancy.
- Malicious ERC-20 behavior.
- Invalid signatures.
- Chain mismatch.
- Processor failures.
- Malformed circuit outputs.
- Unavailable RPC endpoints.
- Wallet rejection.
- Pending and reverted transactions.

Use custom errors and useful events where appropriate.

Prefer a minimal immutable architecture over unnecessary upgradeability.

If privileged administration or emergency controls are required, document them and their implications.

Do not introduce administrator powers that can secretly confiscate entitlements.

Keep personal and merchant-sensitive information off-chain.

Do not claim an independent audit.

Restrict the production pilot to controlled test usage until appropriate security review.

Investigate prepaid service, gift-card, consumer protection and payment regulations for the intended launch jurisdiction.

Do not make blanket claims of regulatory compliance.

## 22. Testing strategy

Create automated tests as part of implementation.

Contract testing:

- Unit tests.
- Fuzz tests.
- Invariant tests.
- Actual X Layer mainnet-fork tests.
- Positive and negative circuit authorization tests.
- Settlement and payment tests.
- Signature and replay tests.
- Expiry and state-transition tests.

Frontend testing:

- TypeScript checks.
- Lint.
- Production build.
- Component or domain tests.
- Playwright browser tests.
- Desktop testing.
- Tablet testing.
- Mobile testing.
- Keyboard navigation.
- Reduced-motion testing.
- Error and loading states.

Required journey:

1. Merchant registers.
2. Merchant defines a service package.
3. Customer receives or purchases ten service units.
4. Customer redeems four units.
5. Customer has six remaining units.
6. Customer initiates an authorized partial transfer or resale.
7. The actual supported TapeOut computation is evaluated.
8. The contract executes a valid transaction.
9. The new owner receives the correct units.
10. The new owner redeems units.
11. The original owner cannot consume transferred units.
12. An excessive transfer is rejected.
13. An expired entitlement cannot be transferred.
14. An expired entitlement cannot be redeemed.
15. Genuine execution evidence is displayed.

Also test a transfer of fewer than all remaining units, such as three out of six, so both owners retain independently tracked balances.

Do not only test the easy case where the complete remaining balance changes ownership.

Use multiple controlled identities.

Clearly distinguish controlled test wallets from independent users.

## 23. Premium frontend creative direction

The frontend must be original, polished and competition-ready.

My design quality benchmarks are:

https://openrail.incepture.dev/

https://github.com/deyoungjohn/openrail

https://pokter.xyz/

Inspect their actual rendered experiences and interactions.

Study relevant public implementation details where licenses permit.

Do not copy their branding, proprietary graphics, complete layouts or business logic.

I want the same level of thoughtful visual craftsmanship and technical credibility, not a visual clone.

Avoid generic AI-generated dashboard aesthetics.

Do not automatically use:

- Dark backgrounds.
- Purple gradients.
- Glassmorphism everywhere.
- Generic blockchain cubes.
- Excessive rounded cards.
- Repetitive feature grids.
- Decorative glowing orbs.
- Meaningless charts.
- Generic hero illustrations.
- Oversized headings without useful product information.
- Fake customer logos.
- Fake usage counters.

Create LastDrop's distinctive visual identity based on value preservation, time-sensitive entitlements and meaningful transfer.

Preferred creative concept to explore:

A premium digital pass and entitlement wallet inspired by modern editorial commerce, carefully crafted tickets and high-quality service booking products.

Consider a warm ivory or off-white canvas, strong dark typography, rich emerald or deep forest accents and restrained amber expiry indicators.

Use this as a starting creative direction, not a rigid instruction if visual research produces a stronger original identity.

The product should feel like a credible consumer commerce platform rather than a cryptocurrency trading dashboard.

## 24. Discover and use installed creative skills

Inspect:

~/.agents/skills

~/.codex/skills

$CODEX_HOME/skills, if configured.

Find actual SKILL.md files.

Potential installed skills:

- Hallmark.
- Impeccable.
- UI UX Pro Max.
- Anthropic Frontend Design.
- Premium UI Design.
- Brand Identity Studio.
- Frontend Motion Design.
- Frontend Visual QA.
- Design System.
- Remotion Agent Skills.
- Hackathon Video Studio.

Do not assume every skill is installed on this second PC.

Read and follow actual installed skill instructions.

Do not reinstall working tools.

Relevant upstream sources:

https://github.com/Nutlope/hallmark

https://github.com/pbakaus/impeccable

https://github.com/nextlevelbuilder/ui-ux-pro-max-skill

https://github.com/anthropics/skills/tree/main/skills/frontend-design

https://github.com/remotion-dev/skills

Verify repository availability, installation methods and licensing.

Do not blindly execute untrusted remote shell scripts.

Do not overwrite existing Codex authentication or account configurations.

If a skill is missing, safely install a suitable verified version when appropriate and authorized, or use the available tools and document the limitation.

Use these skills actively in the design process. Do not merely mention their names in the final report.

## 25. Professional design research

Use relevant free and publicly accessible design research from:

https://www.framer.com/marketplace/templates/

https://21st.dev/

https://recent.design/

https://mobbin.com/

https://landdding.com/

https://motionin.design/

https://60fps.design/

https://reactbits.dev/

https://magicui.design/

https://beui.dev/

https://ui.shadcn.com/

https://footer.design/

https://backgrounds.supply/

https://www.awwwards.com/

https://linear.app/

https://vercel.com/

Research:

- Typography.
- Composition.
- Visual hierarchy.
- Navigation.
- Premium interaction design.
- Information density.
- Mobile adaptation.
- Product storytelling.
- Motion.
- Accessible color systems.

Record useful references and the actual design principles adopted.

Do not copy proprietary assets or bypass paid access.

Avoid spending excessive time browsing design inspiration before delivering core functionality.

## 26. Brand identity deliverables

Create:

- Original LastDrop logomark.
- Wordmark.
- SVG logo.
- PNG logo.
- Favicon.
- Social sharing image.
- GitHub repository preview image.
- Typography system.
- Color system.
- Iconography style.
- Appropriate light and dark brand variants.
- Design tokens.
- Brand and interface guidelines.

Explore a visual identity based on the remaining portion of a pass, a protected final unit, an entitlement in motion or the preservation of unused value.

Avoid generic water droplets unless a distinctive, meaningful design justifies the motif.

Avoid generic hexagons, shields and blockchain network logos.

Verify name availability where practical.

LastDrop is the working project name, not a legally cleared trademark.

## 27. Signature interaction

Build a visual entitlement lifecycle that helps the customer understand the product immediately.

One package contains ten service units.

Four consumed units are visibly distinguished.

Six remaining units remain active.

The UI shows the original expiry and policy.

When three units are selected for transfer, show a transaction preview explaining what the original owner will retain and what the recipient will receive.

After actual transaction confirmation, animate the confirmed state change.

A purchaser should see the acquired entitlement retain its original validity and rules.

Use the unit visualization throughout the product, but adapt its density and size to the context.

The signature visual must be driven by real application state wherever used in the live product.

Illustrative previews are allowed only when labeled.

## 28. Motion and interaction design

Use appropriate tools such as Motion for React, CSS, SVG or GSAP where justified.

Motion should improve:

- Expiry awareness.
- Credit consumption.
- Transfer previews.
- Confirmed ownership changes.
- Redemption.
- Transaction-state feedback.
- Navigation.
- Onboarding.
- Product storytelling.

Avoid excessive animation.

Support prefers-reduced-motion.

Ensure good mobile performance.

Provide excellent loading, empty, success, error, disconnected-wallet and wrong-network states.

Never display a successful transfer animation before the transaction has been confirmed.

Inspect the actual rendered interface after implementation.

Run available Hallmark and Impeccable critiques.

Refine the actual visual output instead of assuming generated components are good enough.

## 29. Public judge experience

A judge should understand LastDrop without installing developer tools.

Provide:

- A clear landing page.
- Immediate product access.
- A no-wallet read-only exploration mode.
- Real verified example entitlements.
- An understandable explanation of the customer problem.
- Live contract and circuit information.
- Genuine transaction receipts.
- A clearly explained TapeOut integration.
- A reproducible technical verification guide.

Consider a safe interactive policy preview so visitors can explore valid and invalid transfer scenarios without broadcasting transactions.

Clearly distinguish this preview from actual execution.

Do not make the entire application a simulator.

Where mainnet state is available, show genuine read-only state.

Do not require judges to own significant funds or expose wallet credentials.

## 30. Deployment and private-key handling

Create a dedicated LastDrop deployment identity if necessary.

Use an encrypted Foundry keystore, hardware wallet or other appropriate secure signer.

Never print recovery phrases or private keys into the conversation, terminal logs, repository or documentation.

Never commit secrets.

Use .env.example containing safe placeholders.

Ensure .gitignore excludes private environment files and sensitive artifacts.

Do not use the deployment wallets of unrelated projects without explicit authorization.

Before any mainnet transaction:

- Verify chain ID.
- Verify destination contracts.
- Inspect calldata.
- Estimate gas.
- Explain the action.
- Show the expected OKB expenditure.
- Show any token transfer or approval.
- Obtain explicit owner authorization.

Use limited token approvals where practical.

Do not assume prior approval for Revora applies to LastDrop.

After deployment:

- Verify source code through the supported X Layer explorer process.
- Record exact contract addresses.
- Record processor and circuit identifiers.
- Record transaction hashes.
- Record actual gas expenditure.
- Verify public reads.
- Execute only authorized verification transactions.
- Record the frontend deployment URL.
- Test the deployed production application.

Do not label an unverified deployment as complete.

## 31. Real user validation and GTM

Prepare a lightweight merchant pilot proposition.

Target independent coworking operators already selling prepaid packages.

The commercial pitch should explain:

- Customers gain confidence when buying prepaid credits.
- Authorized unused credits can introduce new customers.
- Merchants retain control over transfer conditions.
- Merchants may collect a fee.
- Existing expiry restrictions remain intact.
- Outstanding service obligations are not increased by transfers.

Prepare concise merchant interview questions.

Ask about:

- Unused package balances.
- Current refund or transfer policies.
- Operational difficulty of manual transfers.
- Revenue from expired credits.
- Willingness to permit limited transfers.
- Acceptable transfer fees.
- Integration requirements.
- Pilot interest.

Prepare outreach material, but do not send unsolicited campaigns without my instruction.

Do not claim interviews, pilots, users or commercial partnerships that have not occurred.

Owner-controlled demonstrations must be labeled honestly.

## 32. Accelerated implementation phases

The deadline is close. Prioritize functionality and technical evidence.

### Phase 0 — Environment, rules and feasibility

Inspect the repository.

Create project continuity documents.

Verify competition rules.

Research merchant and competitor evidence.

Inspect TapeOut implementations.

Identify a meaningful circuit strategy.

Reproduce real circuit evaluation where technically possible.

Record exact evidence and blockers.

Do not spend an entire development day researching.

### Phase 1 — Contract foundation

Implement merchant registration, service packages, immutable policy versions, entitlement issuance, balance accounting, expiry, partial transfers and redemption.

Create contract tests immediately.

Establish conservation invariants.

### Phase 2 — TapeOut authorization

Implement the verified circuit adapter or equivalent architecture.

Build or reuse the appropriate circuit.

Connect its real evaluation to the protected contract action.

Test positive, negative and failure cases.

Execute mainnet-fork verification.

Record evidence.

### Phase 3 — Commercial transaction lifecycle

Implement fixed-price authorized offers or equivalent secure transfer mechanism.

Implement settlement where feasible.

Build authenticated redemption.

Ensure the complete lifecycle works with multiple controlled identities.

### Phase 4 — Product frontend

Implement the landing page, customer wallet, entitlement detail, merchant workspace, buyer link, redemption interface, public activity and proof experience.

Connect to actual contract state.

Use original branding and high-quality interactions.

Provide useful no-wallet exploration.

### Phase 5 — Visual and functional QA

Run full automated tests.

Inspect actual browser rendering.

Test desktop, tablet and mobile.

Run relevant installed design critiques.

Refine layout, typography, states, accessibility and motion.

Perform security review.

Prepare reproducible evidence.

### Phase 6 — Deployment readiness

Prepare encrypted deployment identity.

Run local and fork preflight.

Estimate costs.

Prepare exact transactions.

Request authorization for required funding and mainnet actions.

After approval, deploy and verify the supported components.

Publish the frontend with appropriate authorization.

Test production behavior.

### Phase 7 — Owner acceptance

Provide a complete testing guide.

Give me the public product URL, GitHub repository, exact deployment information and transaction evidence.

Explain how the TapeOut computation affects a real action.

Explain remaining limitations.

Do not claim production readiness if major functionality remains unverified.

### Phase 8 — Demo and submission

Only after my approval, produce the final professional demonstration video.

Prepare the competition submission package.

Do not submit without my permission.

## 33. Deadline priorities

Target the following order:

P0 — Must work:

- Actual entitlement issuance.
- Partial consumption.
- Policy-controlled partial transfer.
- Correct new ownership.
- Expiry preservation.
- Double-redemption prevention.
- Meaningful real TapeOut integration.
- Strong technical evidence.
- Responsive public application.

P1 — High-value commercial features:

- Atomic resale.
- Merchant fee settlement.
- Secure redemption links or QR requests.
- Public proof experience.
- Premium brand identity.
- Verified public deployment.

P2 — Only if time permits:

- Additional merchant analytics.
- Advanced discovery.
- Multiple service locations.
- Enhanced notifications.
- Additional convenience integrations.

Do not sacrifice P0 functionality to implement P2 features.

If time becomes constrained, produce a complete narrower product rather than an ambitious unfinished one.

## 34. Demo video requirements

Do not begin final video production until I authorize it.

When authorized, inspect and use the installed Hackathon Video Studio and Remotion Agent Skills.

Potential shared workspace:

~/hackathon-video-studio

Official Remotion documentation:

https://www.remotion.dev/docs

Target format:

- 1920 × 1080.
- 16:9.
- 30 fps.
- MP4.
- Approximately 150–175 seconds, subject to the verified competition rules.

Use two distinct professional narrator voices if appropriate free or already authorized tools are available.

Do not spend paid TTS or generation credits without permission.

Use real browser recordings and verified technical evidence.

Do not make the video a slideshow of fictional dashboards.

Suggested story:

Opening: A customer purchases ten coworking passes but must relocate after using four.

Problem: Six prepaid service units are at risk of expiring unused.

Solution: LastDrop allows the merchant to authorize portable remaining credits.

Demonstration: Show issuance, consumption, remaining balance and transfer or resale.

Technical moment: Show the actual TapeOut circuit evaluation and explain the authorization relationship.

Result: Show the buyer receiving valid credits with inherited expiry.

Security moment: Show an invalid transfer or double-redemption attempt being rejected.

Commercial value: Explain customer recovery, merchant fee opportunities and new customer acquisition.

Closing: Show the live application, technical evidence and concise pitch.

Use professional typography, clean motion, legible captions, consistent branding and appropriate audio mixing.

Deliver:

- Editable video source.
- Narration script.
- Storyboard.
- Asset attribution.
- Finished MP4.
- Verified playback.
- Actual duration.
- Exact local file path.

## 35. Submission package

Prepare a complete SUBMISSION.md.

Include:

- LastDrop project name.
- One-line pitch.
- Product description.
- Target market.
- Customer problem.
- Commercial validation evidence.
- Competitor differentiation.
- Business model.
- Customer acquisition strategy.
- Retention strategy.
- Product architecture.
- X Layer integration.
- TapeOut processor address.
- Circuit identifier.
- Circuit specification.
- Actual authorization mechanism.
- Contract addresses.
- Genuine transaction hashes.
- Public application URL.
- Public repository URL.
- Demo video URL when available.
- Product screenshots.
- Judge testing instructions.
- Test results.
- Security disclosures.
- Known limitations.
- Development roadmap.
- Relevant third-party licenses and attribution.

Do not invent any missing submission field.

Mark unavailable information clearly.

Recheck the official submission form and competition rules before finalizing.

## 36. Repository continuity documents

Maintain these documents at appropriate paths:

- AGENTS.md
- MASTER-BUILD.md
- PRODUCT.md
- ARCHITECTURE.md
- BUILD-STATUS.md
- MASTER-COMPLIANCE.md
- DECISIONS.md
- docs/MARKET-VALIDATION.md
- docs/TAPEOUT-INTEGRATION.md
- docs/DESIGN-SYSTEM.md
- docs/DESIGN-REFERENCES.md
- docs/VISUAL-QA.md
- SECURITY.md
- DEPLOYMENT.md
- SUBMISSION.md

Add appropriate README documentation.

The README should present LastDrop professionally and include the product concept, architecture, actual status, technical integration, testing and reproducible setup instructions.

Create useful evidence files rather than excessive repetitive documents.

Keep BUILD-STATUS.md concise and current.

Future sessions should be able to resume development from repository documentation without requiring the user to repeat this prompt.

## 37. Git and progress requirements

Maintain meaningful Git checkpoints.

Commit completed work after successful verification.

Use descriptive commit messages.

Do not force-push.

Do not commit secrets.

Push to the existing authorized project repository when credentials and permissions permit.

If push fails, preserve the local commit and report the exact failure.

At the end of each phase, record:

- Phase completed.
- Implemented functionality.
- Exact Git commit.
- Actual commands executed.
- Actual test results.
- Evidence paths.
- Security implications.
- Outstanding limitations.
- Next phase.
- Owner actions required.

Do not interrupt development unnecessarily just to report phase completion.

Continue directly to the next feasible phase.

When the session ends or owner intervention is required, provide a concise resume directive.

## 38. Final acceptance criteria

LastDrop is not considered complete merely because a frontend builds.

The final submission candidate must establish:

A. Product:

A recognizable user problem and complete usable entitlement journey.

B. Merchant control:

Credits originate from authorized merchants and retain their agreed conditions.

C. Accounting:

Partial consumption and transfer cannot create extra service units.

D. Security:

Invalid, expired and unauthorized transactions are rejected.

E. TapeOut:

Real verified computation meaningfully controls supported application behavior.

F. X Layer:

Actual contract state and execution evidence are independently inspectable.

G. Commercial relevance:

Clear merchant incentives, target customers and credible acquisition plan.

H. Design:

Original premium brand, responsive interface, meaningful motion and professional visual QA.

I. Testing:

Reproducible automated and browser verification.

J. Transparency:

No fabricated metrics, users, contracts, circuits, tests or activity.

K. Submission:

A complete package ready for owner review.

## 39. Strictly prohibited shortcuts

Do not:

- Build a generic marketplace and rename it LastDrop.
- Make a static landing page the primary product.
- Use fictional on-chain activity.
- Invent market research.
- Fake TapeOut integration.
- Trust client-side authorization results.
- Replace real circuit evaluation with a mock and call it production.
- Create an unrelated token.
- Copy Revora's business logic.
- Clone OpenRail's interface.
- Misrepresent test identities as customers.
- Claim independent security auditing.
- Silently change the product direction.
- Spend real funds without permission.
- Submit without approval.
- Declare completion while mandatory tests remain unresolved.

## 40. Start now

Begin actual work immediately.

First inspect the repository and development environment.

Verify the official competition information and establish the technical feasibility of meaningful TapeOut authorization.

Perform the initial commercial validation research.

Create the controlling project documents.

Select the simplest secure contract architecture that preserves service-unit conservation and policy integrity.

Then proceed directly into implementation, testing and product development.

Prioritize the real entitlement mechanism, meaningful TapeOut computation, public X Layer evidence and a complete premium user experience.

You have the complete project directive.

Do not respond with only another proposed implementation plan.

Execute the work, preserve progress in Git, and return an evidence-based report when owner intervention is necessary or the implementation reaches a verified checkpoint.

Build LastDrop.
