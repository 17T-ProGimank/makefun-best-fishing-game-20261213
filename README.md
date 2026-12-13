# TIDELEDGER — Chart the Ember Shoals

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/17T-ProGimank/makefun-best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/17T-ProGimank/makefun-best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A dusk archipelago fishing game in plain canvas + WebAudio — no assets, no network, no build step.

You fish from a lantern boat across three zones — the **Ember Shoals** at dawn, the **Mangrove
Channel**, and the **Moonlit Deep** — filling a catch ledger of 15 original species, completing
three market contracts a day, selling your creel, and upgrading rod, line, lures and boat.
Earn 2,500 coins over your career to relight the harbor lantern and become **Tidekeeper**,
then keep fishing for trophy weights and the Harbor Leviathan.

## How it plays

- **Cast** — aim with the mouse or A/D, hold Space (or mouse) to charge the power meter, release to cast.
- **Bait & depth** — keys 1–3 pick Ember Shrimp / Dusk Moth / Glow Minnow; Q/E set lure depth.
  Every species has favourite zones, baits and depths, and tide phases change bite rates.
- **Hook** — fish shadows circle the bobber; when it dips with a **!**, strike fast.
  A perfect hook tires the fish before the fight starts.
- **Fight** — hold to reel, watch the tension bar, release during surge runs or the line snaps;
  leave too much slack and the fish shakes free. A/D steers.
- **Ledger & contracts** — every catch is written into the almanac (L); three daily market
  contracts pay bonus coins the moment they complete.
- **Shop** — sell the creel and upgrade gear (B). Boat Lv1 opens the Mangrove Channel,
  Lv2 the Moonlit Deep. Progress saves to localStorage.

Keys: `P`/`Esc` pause · `M` mute · `R` restart day · `Z`/`X`/`C` switch zone · `H` help ·
`?seed=123` for a deterministic run.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
node tools/selftest.mjs  # deterministic headless simulation tests
```

Hand-in (copies `game/` + `screenshots/` to the output dir and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/world.js` — pure simulation (no DOM), driven by both the browser and the self-test
- `game/src/data.js` — zones, 15 species, baits, upgrades, ranks
- `game/src/render.js` / `hud.js` — scene painting, HUD and panels
- `game/src/input.js`, `audio.js`, `shots.js` — controls, synthesized sound, staged screenshots
- `methodology.md` — design, balance numbers, and how the screenshots are staged

<sub>Entered on [make.fun](https://make.fun/?ref=m4psg5rh&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
