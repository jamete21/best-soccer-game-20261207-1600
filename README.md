# Ember Cup Soccer

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/jamete21/best-soccer-game-20261207-1600/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/jamete21/best-soccer-game-20261207-1600/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete 5 v 5 soccer game that runs offline in a desktop browser from
static files. Ember Foxes (red) host Azure Waves (blue) for a two-minute
match: kickoff, goals, a roaring crowd, and a full-time whistle with a
result screen and a rematch. Everything — art, names and sounds — is
original work made for this entry.

## How to play

Open `game/index.html` from any static server — no build step, no network.

- **Move** — WASD or arrow keys (you control the Fox nearest the ball)
- **Pass** — J (to the best-placed teammate) or L (through ball into space)
- **Shoot** — K, or click the mouse where you want the shot to go
- **Sprint** — Shift, which drains stamina; a tired player runs slower
- **Switch player** — Tab, **Pause** — P, **Start / Rematch** — Enter

## What is inside

- Passing, pressing, shooting and stamina that reward shaping a move
  instead of chasing the ball: the AI presses the carrier, holds its shape
  off the ball, and its keeper tracks the ball along his line.
- A shot struck hard rises off the turf (the ball has real height, a
  shadow, and gravity), and the crowd jumps and cheers — synthesized with
  WebAudio, no audio files — when the ball crosses the line.
- A scoreboard and clock are always on screen; the match ends at 0:00
  with the full-time whistle, the final score, shots and passes.

## Layout

- `game/index.html` — the page and the pitch canvas
- `game/js/constants.js` — pitch, teams, physics and match numbers
- `game/js/rng.js` — the seeded random stream (deterministic kickoffs)
- `game/js/audio.js` — synthesized kicks, whistles and crowd cheers
- `game/js/input.js` — keyboard and mouse state
- `game/js/ball.js` — ball physics, loft, bounces and goal detection
- `game/js/players.js` — squads, stamina, movement and trapping
- `game/js/ai.js` — pressing, support runs, passing and shooting brains
- `game/js/match.js` — clock, goals, celebrations and full time
- `game/js/render.js` — pitch, crowd, players, ball, HUD and banners
- `game/js/main.js` — the game loop and the human player's actions

## License

MIT — see `LICENSE`.
