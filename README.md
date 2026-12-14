# Tideledger III — The Lantern Cup

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/17T-ProGimank/makefun-best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/17T-ProGimank/makefun-best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A lantern-boat fishing game for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
Fish six named spots across three waters — Ember Shoals at dawn, Mangrove
Channel by day, Moonlit Deep at night — fill a 24-species almanac, sell your
creel at the dock, and out-fish three rival anglers in the 12-day Lantern Cup
to light the 2,500-coin storm lantern.

## How to play

- **SPACE** cast · strike on the bite · hold to reel, release when it runs
- **← →** (or 1–6) choose a named spot — each bends the species mix, trophy
  odds and bite pace
- **↑ ↓** depth band (surface / midwater / deep) · **B** cycle bait
- **L** tide-ledger (almanac + Lantern Cup standings) · **P** dock shop
- **H** photo mode (clean HUD) · **N** end the day · **M** mute

Landing a fish is reading it: runners and divers load the line fast,
thrashers give short safe windows, resting fish let tension fall. Mash the
reel and the line snaps; read the mood and trophies come aboard. Weather,
moon phase and tide move bite pace and trophy odds every day, contracts pay
for named species, and four gear upgrades change the cast, the fight and
the night. Every catch banks Lantern Cup points — trophies ×2.1, perfect-hook
combos on top — while Mira the Heron, Old Tam and Pip Quickcast fish their
own water. The cup is decided on day 12.

## Run it

```sh
node serve.ts          # http://localhost:8080
node tools/selftest.mjs
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Plain canvas 2D + WebAudio, no assets, no network. Deterministic screenshot
staging via `?shot=cover|bite|ledger|shop&seed=3`.

Made with make.fun — join with my referral: https://make.fun/r/m4psg5rh
