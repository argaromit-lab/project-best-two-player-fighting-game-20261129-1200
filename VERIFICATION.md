# Bellforge verification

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
