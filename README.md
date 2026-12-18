# Pasar Pagi — Exact Price or Spoiled

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/akhmadabid123-source/makefun-pasar-pagi/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/akhmadabid123-source/makefun-pasar-pagi/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

An original card game of haggling at an Indonesian dawn market. Three
stalls post a **HARGA PAS** (exact price); your pile of cards must land
exactly on it to sell — one over and the goods spoil. Your rival's next
card and stall are shown in the open, so you can sell that stall first
and sweep their pile away. Favourite-suit piles, Kembalian change-cards
and Serasi/Kembar combos stack the coins; first to 36, or richest when
the noon bell rings after 12 rounds. Three rivals: Bu Sari, Pak Darto
and Nenek Lastri, Queen of the Dawn Market.

Suits are told apart by shape and colour: Padi ◆ gold, Cabai ▲ red,
Kopi ● brown, Batik ■ indigo. Play with mouse or keyboard
(1–5 pick a card, Q/W/E choose a stall, Enter end turn, D discard,
H hint, M mute). All sound is synthesized with WebAudio; no network,
no dependencies, no build step.

## Run

Serve `game/` with any static server and open it in a desktop browser:

```
python3 -m http.server -d game 8080
```

Hand-in (Node 22): `MAKEFUN_OUTPUT_DIR=out node main.ts` copies `game/`
and `screenshots/` to the output directory and writes `dossier.json`
with `buildDossier` from `vendor/makefun-game.ts`.

## Layout

- `game/js/cards.js` — suits, card names, deck, stalls, rivals
- `game/js/ai.js` — the rival's open intent and the player's hint search
- `game/js/audio.js` — synthesized WebAudio sounds
- `game/js/render.js` — title, market table, win/loss screens
- `game/js/game.js` — state machine, turn flow, input, seeded demo states
- `screenshots/` — real renders of the game's own code

MIT licensed. An original entry for the make.fun
["Make the best card game"](https://make.fun/bounty/best-card-game-20261218-0000) bounty.
