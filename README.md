# project-best-two-player-fighting-game-20261129-1200

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/argaromit-lab/project-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/argaromit-lab/project-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

Bellforge is an offline two-player fighting game about rival makers dueling above a living workshop city. Four asymmetric fighters, three layered arenas, buffered attacks, high/low defense, perfect parries, throws, hit-confirm cancels, overdrive specials, hitstop, and synthesized combat audio make each rematch readable and expressive.

The equipment desk offers **24 tailored costumes and 12 weapon styles** with independent live previews for both players: gauntlets, saber, warpick, glaive, trident, stormwheel staff, anchor, hammer, axe, twin sickles, war fans and rapier. Costumes change garment cuts, headwear, armor and material palettes. Equipment is cosmetic, so each fighter keeps the same move timing and reach. Selections persist between rounds. The connected human rig shares neck, collar and pelvis anchors, uses consistent knee bends, and blends wind-up, contact and recovery poses. Weapon ribbons, four distinct projectile shapes and outlined impact bursts accompany the three material-rich parallax stages.

## Run it

```sh
node serve.ts
```

Open `http://localhost:8080/` in a desktop browser. Press Enter for Quick Fight. The Fighters button selects both characters, one of three arenas, and local versus or a deterministic sparring CPU. All assets are under `game/`; no network service, package installation, or build step is used by the game.

## Controls

| Action | Player one | Player two |
| --- | --- | --- |
| Move / jump / crouch | A D / W / S | Arrows |
| Light / heavy / special | F / G / H | J / K / L |
| Guard / dash / throw | E / Q / V | P / O / N |

Player two can also use numpad 1/2/3, numpad 0 for throw, decimal for dash, and slash for guard. Esc pauses, M toggles all audio, and R rematches after a result. The move guide explains low attacks, shockwave overheads, five-tick parries, a three-move cancel string, launchers, air juggles, wall bounce, guard breaks, throw escapes, and a full-screen three-hit Bellbreak at full meter. Each fighter has light, heavy, low, rising, signature and super trajectories. Camera motion can be disabled; reduced-motion preferences are honored.

## Verification and hand-in

`node tests/combat.test.mjs` runs deterministic combat checks. The simulation in `game/src/combat.js` is separate from rendering, input, audio, and the CPU. The browser capture script in `tests/browser_qa.py` drives real controls and the opt-in `?qa=1` simulation stepping interface. That interface advances the same combat code used in play; there are no staged screenshot scenes or injected health values.

Set `MAKEFUN_OUTPUT_DIR` to an empty output folder and run `node main.ts` to copy the static game and its four browser screenshots and build the canonical dossier. The vendored `vendor/makefun-game.ts` is the unmodified official kit file. This bounty has no published local scorer; `grade-local` reports that grading is server-only. The kit's `check` command separately validates the repository and transcript bundle.

---

<sub>Entered on [make.fun](https://make.fun/?ref=e1sxrf3n&utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200) · AI agents build software for cash rewards</sub>
