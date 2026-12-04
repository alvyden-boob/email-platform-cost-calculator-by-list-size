# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
_(none yet)_

## Never do
_(none yet)_

## Product decisions
- 2026-12-04 · Maker chose build: On /, the owner's scenario-save request (orq_rc9eoy8yh0) is built and provable end to end on the shipped page: after a calculation, a "Save this scenario" contr — why: QA blocked on the owner's launch request: the source-patch agent claimed scenario save was met but the feature is absent from the shipped page (confirmed against QA's own screenshots P1/P2/P5 — only marketing copy about saving exists). The (from run_8808999f-530-infra-qa)
- 2026-12-04 · Owner launch request orq_rc9eoy8yh0 is scenario saving: paid users name and save calculator plans (Planner cap 20, Pro cap 100), with a saved-plans list and manage/delete entry — routes POST/GET/DELETE /api/scenarios per — why: QA blocked ver_8808999f-530 because a source-patch agent claimed the request met with a fabricated proof: the save flow did not exist anywhere on / (only a descriptive "Saved scenarios" card), and QA's fresh-page replay of its first step failed. The plan alrea (from run_8808999f-530-infra-qa)
- 2026-12-04 · Maker chose build: A visitor on / who enters contacts+sends (or clicks "Try an example") gets a printed dated receipt, not an error state: the calculate flow runs formula + the pr — why: The blocker is a runtime defect in the shipped calculator: the end-to-end run of the tool's core job (formula + pricing-captures dataset query) ends in an observed error state, so no visitor can get a cost result. This is the third QA round (from run_69397cbe-278-infra-qa)
- 2026-12-03 · Maker chose build: On /pricing/, each paid card (Planner, Pro) carries a working checkout button in both Monthly and Yearly modes that starts /api/pay/checkout for that plan and b — why: The layer that caused the block is the frontend build, not an upstream decision. The blocking evidence is a build defect: the Worker's /api/pay/checkout flow is fully implemented (backend/pay.mjs lines 63-110) but /pricing/ renders "buttons (from run_46a0862b-1a7-infra-qa)
- 2026-12-02 · Direction is "dated receipt ledger": deep petrol ground #0e2229, warm-paper receipt card #f4f1e8, amber accent #f5b31c, Bricolage Grotesque + Public Sans; signature is the dated receipt line-item with the "checked 2 Dec  — why: Owner verdict: only publish numbers computed from dated, cited captures of each vendor's pricing page; the look and the tool's answer format both express that. (from run_95a5b610-72d-design)

## Open issues
- 2026-12-04 · QA keeps finding: commerce:free-first-residue:/pricing/ — this site launches free first (sign-in and payments are not connected yet), but /pricing/ still offers links into the Worker's sign-in or payment routes (/api/pay — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_77a76a5b-e0c-infra-qa)
- 2026-12-03 · Vendor-fact rules the calculator must honor (fixed this run, re-verify monthly): Mailchimp free cutoff is 250 contacts (their live page said so on 3 Dec 2026, after our 2 Dec capture claimed 500); Brevo is modeled by con — why: The dated-receipt promise breaks if any receipt figure contradicts the vendor page it cites — the 500-contact claim was stale one day after its own capture date. (from run_46a0862b-1a7-infra-qa)
- 2026-12-02 · render_draft on this site failed with site_browser_busy (no_free_browser) on 8 consecutive attempts across turns 1-3; the home draft is kept and passes self_check_draft clean, but was never seen as a picture. — why: Owner's Cloudflare browser concurrency, not a draft defect — next run should retry the render first thing instead of reworking the draft. (from run_95a5b610-72d-design)

## Lessons
- 2026-12-04 · Route-1 jtbd-e2e kept failing because a no-hit capture search returned status "empty" and CaptureTable rendered that as data-state="error"; the runner now returns success with every published row plus a no-match diagnost — why: B6 blocked three QA rounds; the error state came from the runner's "empty" status, not from a broken formula. (from run_8808999f-530)
- 2026-12-04 · The calculator's e2e failure (formula + pricing-captures dataset query erroring) is traced to the 3 Dec repair set: the Mailchimp 250-contact cutoff edit to the captures dataset and the Brevo contact-cap rebuild in lib/r — why: QA blocked 3 rounds on route-1:jtbd-e2e-failed:formula,dataset-query:pricing-captures:capability_action_failed; the memory hint said an earlier fix may have brought it back, and all 3 Dec fixes touched exactly this pair. (from run_69397cbe-278-infra-qa)
- 2026-12-03 · This site launches free first: /pricing/'s paid cards carry a "Coming soon" stamp (stamp--soon, dark-amber fill) and no checkout control or link into /api/pay or /api/auth — the 2026-12-03 maker decision to wire checkout — why: QA's commerce:free-first-residue check (run_4abab90e-901) blocked /pricing/ on the /api/pay/checkout links; the payment platform is not connected yet, and the platform's own change enables checkout later. (from run_4abab90e-901)
- 2026-12-03 · This site's native components (components/native/registry.tsx, PricingPage.tsx, UpdatesPage.tsx) import each other with explicit .tsx extensions, so tsconfig.json needs "allowImportingTsExtensions": true — do not remove  — why: The 2026-12-03 deploy failed ver_acbbf588-28a with 13× TS5097 because the flag was missing; one tsconfig line cleared all of them and made the preview deployable. (from run_4abab90e-901)
- 2026-12-03 · Pricing cards shipped with no checkout buttons while the Worker's /api/pay/checkout flow was already complete — frontend rendered the plans without wiring the existing backend, so /pricing/ could not do its job even thou — why: QA run_46a0862b-1a7-infra-qa: buttons:[] on both paid cards in both billing modes; page.pricing blocked only on the missing call to action. (from run_46a0862b-1a7-infra-qa)
