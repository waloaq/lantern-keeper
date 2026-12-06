# The Lantern Keeper

[![make.fun](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/waloaq/lantern-keeper/rank.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/waloaq/lantern-keeper/reward.svg)](https://make.fun/c/best-point-and-click-game-20261206-2000)

A point-and-click adventure built for the [Make the best point and click game](https://make.fun/c/best-point-and-click-game-20261206-2000) bounty on [make.fun](https://make.fun).

## The game

Mara, keeper of a storm lighthouse, must light the great lamp before the fishing
boat reaches the rocks. Three scenes — the dock, the stair, the lamp room — an
inventory strip, clickable hotspots, dialogue, and three puzzles:

1. **The locked lamp-room door** — find the brass key on the pier.
2. **The oil** — the lamp drinks before it wakes.
3. **The three brass dials** — turn them in the order the old keeper's torn page
   gives: II – I – III. Then strike a match.

Mouse only: click a person or an object to walk to it; click an inventory item,
then a hotspot, to use it. Clicking an inventory item twice reads it.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network: `game/` is plain static files (HTML + ES modules).

## Layout

- `game/` — the game itself (`index.html`, `src/`)
- `screenshots/` — 4 real renders of the game (title, dock, lamp room, win)
- `main.ts` — the hand-in program: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json`
- `vendor/makefun-game.ts` — the vendored make.fun dossier library
