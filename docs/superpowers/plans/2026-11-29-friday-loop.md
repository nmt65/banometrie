# Până Vineri: design fidelity and weekly choices

> Execution: subagent-driven-development. User approved the six additions on 29 November and explicitly requires design repair first.

**Goal:** Match the approved portrait town, then make six financial choices playable and retain a report at each virtual Friday.

**Architecture:** Existing Vite/TypeScript DOM app and pure economic engine. Art remains layered below accessible controls. Extend versioned saves without discarding existing progress. Friday means virtual days 5, 10, 15, not a real calendar reminder.

**Spec:** User-approved proposals plus `C:/Users/nmt/Downloads/Pana_vineri_Masterplan_Joc_Codex.txt` as design reference; this document does not authorize unrelated features.

## Constraints
- Preserve original six avatar outfits, mobile full-bleed composition, warm illustrated style from outputs/concepte-android/02-oras-aprobat.png.
- No accounts, live financial services, real payments, real children’s data, recurring real-time requirements.
- Integer minor units, protected food and reserve, idempotent rewards, local save migration.
- Publication stays in nmt65/banometrie; current application release held until visual check.

## Work and ownership
- [ ] Visual gate: avatars.ts/css + world.ts (characters agent); android.css (story agent); mobile.ts/icons (root). Inspect real screenshots at 390×844 and landscape. Fix avatar crop, clipped labels, HUD collision, faint art and controls before gameplay implementation.
- [ ] engine.ts/storage.ts + unit tests (economy agent): new-game emergency Friday, legacy save migration, archived Friday reports, purchase preview/defer/revisit, basket checkout, phone decisions, virtual microbusiness. Pure comparison query preserves original state. Validate corruption and duplicate submissions.
- [ ] experiences.ts + content and focused tests (story agent after design gate): render interactive shopping, fictional phone and small business; clearly label unit costs and revenue vs profit.
- [ ] reports/choice UI + main.ts integration (root): confirmation, next-day wishlist, Friday summary/history, alternative purchase comparison, new activity entry points.
- [ ] Journey and distribution QA (agents/root): two complete weeks, no optional bonus route, reload, report immutability, old saves, mobile controls, offline and /banometrie/ assets. Screenshot actual product.

## Review focus
1. Repeated click/reload must not duplicate spending, profit or weekly report.
2. Old Wednesday emergency saves remain readable, new adventures use Friday.
3. End-of-week snapshot must not change when deposit closes or next week begins.
4. Comparison must state exactly what is recalculated and never overwrite the actual adventure.
5. Small phone screens, keyboard and reduced motion must retain actionable controls.
