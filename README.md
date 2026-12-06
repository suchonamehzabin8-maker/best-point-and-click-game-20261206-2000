[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/suchonamehzabin8-maker/best-point-and-click-game-20261206-2000/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/suchonamehzabin8-maker/best-point-and-click-game-20261206-2000/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Clockwork Conservatory

A complete, original point-and-click adventure painted entirely in code — no image or audio files, no network requests, just static HTML and JavaScript.

The glasshouse city of Vessaline has flooded, its dawn-bell has stopped, and the sun-seed that feeds the conservatory is locked away. You play **Wren**, a young botanist-mechanic in a teal coat and amber scarf, who must restore the dawn before the tide takes the last garden. **Pell**, a gentle gardener automaton with a cracked voice-box, keeps the seedlings — and the answers.

## The story in three rooms

1. **The Flooded Conservatory** — rain on the panes, ankle-deep water, a vine-choked pump. Talk to Pell, take his pruning shears, cut the vines, pull the red lever, drain the glasshouse, and recover the brass key and glass vial from the basin.
2. **The Tide Library** — tall shelves, a glowing plankton pool, and three brass sluice dials. Read the tide chart (shell, wave, star), set the dials, open the seed vault, and fill your vial with living light.
3. **The Bell Garden** — a rooftop at dusk under paper lanterns and fireflies. Plant the sun-seed, water it with plankton light, ring the great bell, and answer the fireflies' chime song. Dawn breaks; the seed blooms.

## How to play

- **Click** the floor to walk; click a glowing hotspot to use it. Wren walks there, then interacts.
- **Verbs**: pick Look, Take, Use, or Talk (buttons, keys 1–4, or right-click to cycle), then click a hotspot.
- **Inventory**: click a satchel item to select it, then click where to use it (shears on vines, key on gate, vial on pool…).
- **Dialogue**: click or press Space to continue; choose replies when Pell offers them.
- **Keyboard**: arrow keys / A,D walk, E interacts with the nearest hotspot, Tab or hold Space highlights every hotspot, H asks for a hint, M mutes, Esc pauses.
- Progress saves automatically in your browser — use **Continue** on the title screen. The ending reports your time, hints used, and clicks.

## Features

- Three fully painted rooms with parallax, animated water, rain, plankton sparkles, fireflies, falling petals, and a dawn that actually breaks
- Walk-cycle character animation with depth scaling, reaching interactions, and rim light
- Branching dialogue with a choice conversation, typewriter text, and painted portraits
- A Simon-style firefly chime puzzle, a dial-order puzzle, and item-combination puzzles
- Synthesised WebAudio soundscape: per-room ambient pads, pump, dials, chimes, and the dawn bell
- Objective line, hint system, pause menu, title/win screens, and a screen-reader status line
- Deterministic screenshot staging (`?shot=cover|library|bell|ending&seed=7`) and a built-in solve-through self-test (`?selftest=1`)

## Run it

Serve the `game/` folder with any static server and open it in a desktop browser:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

To rebuild the submission dossier (Node 22+):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see [LICENSE](LICENSE).
