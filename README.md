# TIDELEDGER II — The Ember Shoals at First Light

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/17T-ProGimank/makefun-best-fishing-game-20261213/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/17T-ProGimank/makefun-best-fishing-game-20261213/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

You keep a lantern boat on three waters — the Ember Shoals at dawn, the
Mangrove Channel by day, the Moonlit Deep by night. Read the surface rings
where fish gather, the day's weather, the turning tide and the moon; cast
to a hot spot, strike the instant the bobber dips, then land the fish by
reading its behaviour — runners, divers, thrashers and calm fish each surge
differently, and mashing the reel snaps the line. Sell your creel at the
Lantern Dock, fill the 18-species almanac, complete daily market contracts,
upgrade rod, line, lures and boat, and earn 2,500 coins to relight the
great lantern.

## Play

```sh
node serve.ts
# then open http://localhost:8137/
```

No build step, no dependencies, no network: plain canvas 2D and WebAudio,
every fish drawn in code. Progress saves to localStorage.

- **← →** aim at the rings · **hold/release SPACE** charge and cast
- **SPACE** strike on the **!** (early = perfect hook, builds a combo)
- **hold SPACE** reel · **release** ease the line during a surge
- **B** bait · **Q/E** depth band · **1/2/3** zone
- **L** tideledger (almanac, contracts, the day's worth) · **P** dock shop
- **V** sell creel (in shop) · **N** end the day

## What's in the water

- 18 species with distinct silhouettes — whiskered Ember Koi, toothed
  Mangrove Pike, ribbon eels, a Moon Ray, a spiked puffer, lanternfish with
  lit lures, and the Lantern Leviathan — each with zone, depth, bait,
  weight range, price and fight behaviour.
- Weather per day (calm / rain / wind: bite rate, cast drift, rarity),
  an 8-phase moon that lifts the Deep's rare fish at full moon, and tides
  that turn every 3 casts and move the feeding depth band.
- Hot spots you read from surface rings, rising bubbles and a circling
  bird; they drift and re-form.
- Perfect-hook combo streaks (+10% value each, capped +50%), trophy fish
  (+50%), daily contracts, a trophy photo card on every landing, and four
  3-level upgrades.
- Deterministic screenshot staging: `?shot=cover|bite|ledger|shop&seed=20261214`.

## Verify

```sh
node tools/selftest.mjs   # 23 checks: species, bite weights, fight sim, economy
node main.ts              # writes game/, screenshots/, dossier.json to $MAKEFUN_OUTPUT_DIR or /output
```

Source is split one job per file under `game/src/` — `species-data`,
`weather-and-tides`, `world-state`, `fish-fight`, `render-scene`,
`render-fish`, `hud-panels`, `input-controls`, `audio-synth`,
`shot-staging`, `main`. Design numbers and balance evidence are in
`methodology.md`. MIT licensed.

---

Built for the [make.fun fishing bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
Optional: earn referral rewards, a second way to make money —
join make.fun with referral code `m4psg5rh`: https://make.fun/r/m4psg5rh
