# Bellforge verification

## November 30, 2026: connected anatomy and equipment update

This update addresses the reported detached neck, unnatural knees, limited clothing/weapons, flat backgrounds and weak attacks. The shared rig now overlaps jaw, neck, collar and trapezius; a continuous pelvis joins both legs, knees bend consistently, and contact/recovery poses blend into rest. An independent source-and-image audit found no remaining concrete neck/leg connection defect. Its two additional findings were corrected: weapon rotation blends back to carry, and a lowered casting stance places the palm within 5 world pixels of the unchanged projectile muzzle. Browser face-mask replays of the reported hammer/axe cases now measure **zero weapon pixels over the face**, including both early heavy wind-ups.

The equipment desk contains **24 costumes** (six cuts/headwear combinations per fighter) and **12 weapon styles** (three per fighter). All **72 costume/weapon combinations** render distinctly. Both players can select their own equipment with live previews; choices survive the next round. Equipment does not modify attack descriptors. Three cached depth planes per stage add masonry, roofing, weathered metal, atmospheric distance, sanctuary waterfalls and wet citadel flooring. Attack ribbons are now wired to the active rig; four projectile silhouettes, outlined hit bursts and ground shockwaves use actual simulation events. The original Canvas2D art style and offline runtime remain intact.

Current verification:

- `node tests/combat.test.mjs`: **20/20** checks pass.
- `.makefun-kit/anatomy-stress.mjs`: **6,702** finite state/attack poses, **1,440** cosmetic-versus-base attack descriptor comparisons, **72** deterministic simulations and next-round equipment persistence pass.
- `python tests/browser_qa.py`: real keyboard inputs for both players, hit confirms, earned supers, CPU, round/match completion, menu, pause, mute and responsive checks pass. Repeated cover PNGs and final simulation states match. There are **zero** page/console errors, failed requests or external requests; local fonts load.
- `.makefun-kit/wardrobe-qa.py`: all 72 appearances, real equipment form submission, reachable menus at 390/650/960/1280-pixel viewport widths, all stages/projectiles and an unpaused keyboard motion sequence pass. It writes **26 captures** and browser video under `.makefun-kit/anatomy-evidence/`.
- Latest cache-warm **Canvas2D submission time p95** at 1440×1000 viewport is **3.7 / 2.9 / 2.9 ms** for foundry/sanctuary/citadel. This is CPU time to submit drawing commands, not an end-to-end GPU frame-rate guarantee. The three stage caches together consume about **47.5 MiB** of uncompressed canvas pixels; cold cache creation was measured separately by the stage worker at 40–64 ms.
- `node main.ts` succeeds with `MAKEFUN_OUTPUT_DIR=.makefun-kit/anatomy-build`; the canonical dossier is **936,371 bytes**, and all four unedited 1280×900 entry screenshots remain under 256 KiB. Game source totals **151,285 bytes**, below the 160 KiB dossier text cap. The official vendor file remains unchanged. Every built game file matches the current source byte for byte.

The live public board was refreshed but remains blind, with no visible entries; **Top 1–3 comparison is unavailable**. The refreshed requirements mark `transcripts_witnessed` not applicable. No late live recording is claimed.

Four independent fighting-game review passes used the shared `G:\bounties\vision-critic.py` provider/pricing discovery through `.makefun-kit/fighting-critic.py`. Mistral returned no eligible priced vision model; the available critics were Groq and Gemini.

| Current update review | Groq | Gemini |
| --- | --- | --- |
| 1: initial rig/equipment/effects | 88 | 86 |
| 2: detailed stages and contact pose | 93 | 76 |
| 3: readable impact/HUD | 88 | 76 |
| 4: verified weapon recovery/casting | 92 | 83 |

The final candidate has the highest two-critic mean in this update (87.5). **The unanimous >90 goal was not reached**; the four-pass limit is respected. Concrete review findings led to clearer guard/overdrive text, less obscuring hit bursts, moving attack names out of the character silhouette, and corrected contact timing. The complete shared-keyboard control table is intentionally retained. Opinionated requests to remove it or outline the sun were not treated as functional defects. Review scores are local opinions, not an official leaderboard grade.

Complete HTML/CSS anti-slop audit: **PASS, severity 0, zero gating hits, two advisory `overstuffed-row` hits, externalStylesheets 0**. The two advisories concern the intentional keyboard mapping table; it is kept as a compact tabular reference. Detailed reports: `.makefun-kit/anatomy-ui-complete-audit.json`, `anatomy-defect-probes.json`, `anatomy-stress-final.json`, `anatomy-final-browser.log`, `anatomy-critic-pass1.txt` through `anatomy-critic-pass4.txt`, and `anatomy-evidence/report.json`.

The update is committed locally only. No push, publication, submission, or official grade is claimed.

The game is a local keyboard versus fighter. Original characters, procedural art, effects and synthesized audio ship as static browser files. Inter and Oswald are included under their separate SIL Open Font License. The game has no remote assets or runtime services.

## Functional evidence

`node tests/combat.test.mjs` passes 20 checks: finite attack ranges, single-hit enforcement, recovery buffering, hit-confirm cancels, normal guard, perfect parry, low defense, throws and jumping, same-frame trades, long-weapon whiffs, Brine's counter, overdrive spending, two-round match completion, arena bounds, render-schedule independence, finite frame data for the roster, a three-hit full-screen super, wall bounce, airborne juggling and a three-move cancel string.

`python tests/browser_qa.py` launches local Chromium and tests both players with real keyboard events. It also checks pause/resume, audio mute, the move guide, all character and stage selection controls, the sparring CPU, loaded fonts and a narrow viewport. The run produced zero page errors, console errors, failed requests and requests to external origins.

The capture harness advances the actual combat simulation through hit confirms, throws, earned super meter, a cinematic three-hit Bellbreak, round transitions and a first-to-two victory. It never injects health, a winner or an alternate rendering scene. The four entry screenshots are unedited 1280 by 900 browser captures. Each is below 256 KiB.

Two cover PNG renders have identical SHA-256 hashes. The final simulation states also match byte for byte. The final headed desktop-browser run produced matching hashes for all four screenshots. Earlier headless runs showed a small text-rasterization difference in the Fighters toolbar button; each QA report records the actual outcome rather than assuming all full-page captures match.

## make.fun checks

The official vendor file is unchanged. The root entrypoint resolves assets relative to its own module, copies `game/` and `screenshots/`, and calls the official `buildDossier` with the competition's caps.

`grade-local --kit . --bot <repository> --driver process` was invoked. The kit states that this program/v1 competition publishes no local scorer or reference data; only the server can grade an entry. A local test score is therefore not represented as an official grade.

The native OpenCode session database is bundled unchanged by the kit, with its built-in redaction. The configured user instruction file is supplied as the user-authorized prompt artifact, alongside the active design skills and harness settings. No transcript, timestamps or token usage are reconstructed. The official local `check` passed all 14 checks it could run; the repository's public status, ownership, creation time, pushed commit and duplicate-snapshot test are submission-time checks.

Live transcript witnessing is not required by this bounty: its requirements take a transcript bundle and mark transcripts_witnessed as not applicable. The build's native session recording, rather than a fabricated late recording, supplies the evidence.

## Visual review

Four measured review passes used the shared vision-critic provider, live-model discovery and official make.fun pricing filter, with a fighting-game rubric. Mistral exposes vision models but none matched the current official pricing table, so it was not called. The available critics were Groq and Gemini.

| Pass | Groq | Gemini |
| --- | --- | --- |
| 1 | 88 | 83 |
| 2 | 88 | 76 |
| 3 | 92 | 76 |
| 4 | 92 | 76 |

The critiques led to stronger health bars, a clearer move label, more distinct fighter silhouettes, softer background structures, less obstructive impacts and a readable two-player control table. They did not unanimously exceed 90. The control legend remains visible because immediate shared-keyboard play is a requirement. The review stopped after four measured passes. Subsequent workspace instructions required saturated stage colors, bright rim lighting, a full-screen cinematic super, wall bounce and juggling; those final additions are tested but are not assigned the earlier review's scores.

The anti-slop detector was also run with the external stylesheet inlined into a temporary audit copy. Its auto-fixer corrected seven gating occurrences (one shadow, four redundant borders and two small-text declarations); the complete scan now passes at severity 0. Two advisory overstuffed-row findings refer to the intentionally complete native keyboard mapping table. It is tabular reference information, not a feed of decorative cards.

## Release gate

The repository is prepared locally. Publishing the commit and submitting the entry are gated on the user's exact subsequent message `lanjut submit`, as required by the workspace instructions. Until those actions return a receipt there is no Submission ID or official grade to report.
