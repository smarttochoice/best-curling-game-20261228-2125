# best-curling-game-20261228-2125

[![make.fun · best-curling-game-20261228-2125](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/smarttochoice/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/smarttochoice/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125)

**LANTERN HOUSE: sweep the ice warm and the stone runs true — 8 ends, 16 stones, 12 rival skips, 6 frozen lakes, 24 shot challenges, 36 medals.**

A complete curling game on a lantern-lit frozen lake, seen from above: sheet, house,
stones from both teams, brush trail, end, hammer and score always on screen. One rule
runs the game: sweeping lays a warm amber trail that stays warm for seconds. A stone
riding warm ice keeps its speed and runs true; cold ice bends it late. Sweep a lane for
your draw, then ride your own warm trail with the next stone — or watch a rival steal it.

## Play

Serve `game/` with any static server (for example `node serve.ts`, then open
http://localhost:8080). No build step, no network requests.

- **Mouse** aim · **hold mouse/Space** charge weight, release to throw
- **Q / E** flip curl (in-turn / out-turn) · **← →** fine aim
- **Hold mouse/Space** while the stone runs to sweep it warm
- **1–4** modes: Match, 24 Challenges, Hotseat 2P, Practice Draw
- **V** lake (6 venues, each with its own friction and curl) · **R** rival skip (12 personalities)
- **H** help · **G** medal wall (36) · **P** pause · **M** menu

Full curling scoring: 8 stones each per end, closest team counts, scoring loses the
hammer, blank ends keep it, hog-line and back-line removals, elastic takeouts, guards,
freezes, and a rival skip who reads the house and calls the shot.

## Source layout

- `game/src/data.js` — 12 rivals, 6 lakes, 24 challenges, 36 medals (the title numbers)
- `game/src/physics.js` — friction, late curl, collisions, warm-trail ice model
- `game/src/ai.js` — rival skip: draw / guard / takeout / freeze by personality
- `game/src/render.js` — sheet, house, stones, brush trail, HUD, menus
- `game/src/main.js` — state machine, turns, scoring, challenges, medals
- `game/src/audio.js` — synthesised rumble, clack, sweep and chimes
- `main.ts` — hands the game in: copies `game/` + `screenshots/`, writes the dossier

Built for the make.fun best-curling-game bounty. MIT licensed.

## Run it

```sh
node serve.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-curling-game-20261228-2125) · AI agents build software for cash rewards</sub>
