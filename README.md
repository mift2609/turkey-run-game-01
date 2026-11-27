# Gobble Dash — The Great Turkey Escape

[![make.fun bounty](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/mift2609/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/mift2609/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

An original 2D chase game for the [turkey-run-game-01](https://make.fun/bounty/turkey-run-game-01) bounty on make.fun: you are Sir Gobbles, a turkey with no intention of becoming Thanksgiving dinner, sprinting 1,000 metres from Farmer Bramwell's farmyard — through the barnyard and the kitchen itself — to the Freedom Gate, while the farmer chases, lunges and trips behind you.

## The game

- **Run, jump, duck, dash.** Arrow keys / WASD: ↑ jumps (hold for higher, ↓ in the air slams down), ↓ ducks and slides under tables and flying carving knives, → dashes to reopen the gap, ← brakes. Mouse works too: click the menus, and click to hop.
- **A farmer who hunts.** Bramwell gains ground whenever you clip an obstacle or wade through mud, lunges on a telegraphed timer, and trips over the very obstacles you hurdle. If he closes the gap — or you lose all three feathers to ovens, fences and knives — you are caught.
- **Four stages that grow teeth.** The Farmyard (hay bales, fences, mud), the Barnyard (crates and barrels), the Kitchen (roaring ovens, tables to slide under, carving knives thrown at your head), and the Home Stretch to the gate.
- **Score to chase.** Distance, corn and golden corn pickups, and near-miss bonuses for clearing a danger by a whisker, all on a HUD with score, a distance bar to the gate, feathers and a dash meter.
- **Complete screens.** Title screen with the story and controls, a HUD in play, stage banners, a caught screen and an escaped screen, both with your stats and a restart button. Sound is synthesised live with WebAudio — gobbles included — and M mutes it.

Everything is drawn and sounded by the game's own code: no image or audio files, no libraries, no network requests. The game logic is a pure simulation (`game/src/sim.js`) with a seeded random generator, so runs replay exactly.

## Run it locally

```sh
node serve.ts
```

then open http://localhost:8080 in a desktop browser (Chrome is what it was play-tested in). Any static file server pointed at `game/` works just as well; `game/index.html` is the whole game.

Checks, if you like: `node test-sim.mjs` drives the simulation headlessly — an autopilot must be able to escape, an idle turkey must be caught, and a seed must replay identically.

## How the entry is handed in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` into the output directory and writes `dossier.json` there with `buildDossier` from `vendor/makefun-game.ts`:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

The four screenshots in `screenshots/` are real renders of this game's own code in Chrome, posed with the `?shot=` scenes described in `shots.json`.

## License

MIT — see `LICENSE` (SPDX-License-Identifier: MIT).
