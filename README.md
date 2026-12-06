# Drift Atlas

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/khaliefk/best-space-exploration-game-20261204-1200-r2/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/khaliefk/best-space-exploration-game-20261204-1200-r2/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

A star-charting expedition game. You fly a survey ship east from home
station across a chart of fourteen worlds. An ion storm is eating the chart
from the east, so every leg is a wager: the far worlds pay the most data,
and the storm reaches them first.

## How to play

- WASD or arrow keys: thrust. The ship drifts, so plan your stops.
- Shift: boost (burns fuel fast). X: brake.
- SPACE: fire a scan pulse. Worlds it touches report their kind and rough
  value in the discovery log.
- E: hold beside a world to chart it. Hold near home station, slow, to dock.
- Click: set a course marker. The objective line prices the leg in fuel,
  and prices the trip home, before you commit.

Charting pays data, and what a world is changes the route. Gas giants give
back fuel and bend your course with gravity. Ice worlds patch the hull.
Ruins point at the anomaly. The anomaly pays the best data on the chart and
pushes back hard. Cache buoys trade held data for a full tank.

Data only counts once it is banked at home. Docking refills the tank and,
after a good trip, the yard offers one refit: a bigger tank, a cheaper
engine, a longer scanner, plating, drift fins or a data vault. Bank the
target before the storm clock runs out. Win, and the next expedition gets a
higher target and a faster storm.

You lose if the hull breaks up, the tanks run dry, or the storm reaches
home with the target unbanked. Data still aboard is lost with the ship.

## Running it

The game is static files under `game/`. Serve that folder with any static
server and open `index.html` in a desktop browser. No network, no build
step, no downloads: art and sound are drawn and synthesized in code.

The hand-in program is `main.ts` (Node 22, standard library only). It
copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the kit library in `vendor/makefun-game.ts`.
Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## Layout

- `game/src/world.js` builds the seeded star chart: worlds, rocks, storm.
- `game/src/ship.js` runs the drift physics, gravity and rock hits.
- `game/src/scan.js` runs the scan pulse, charting and discovery effects.
- `game/src/expedition.js` holds the resources, docking, refits and endings.
- `game/src/render.js` draws the chart, worlds, storm and ship.
- `game/src/hud.js` draws the resource bars, log, star chart map and screens.
- `game/src/input.js`, `game/src/audio.js`, `game/src/rng.js` cover input,
  procedural sound and seeded randomness.
- `game/src/shots.js` stages the deterministic screenshot states.
- `game/src/main.js` wires it together and runs the frame loop.

Screenshots were taken from the game's own code in a headless browser at
`?shot=cover`, `?shot=chart`, `?shot=dock` and `?shot=storm` with seed 7
(see `shots.json`).

MIT licensed. See `LICENSE`.
