# Metris

Tetris where every cell of every tetromino is a Mario character's head, built from scratch with
[p5.js](https://p5js.org/) and Claude Code (Opus 5).

Mario, Toad, Luigi and Bowser rain down four at a time. Each *cell* draws its own face, so a
single piece is already a crowd and the stack you build is a pile of heads. Inspired by
*Puyo Puyo Tetris*, which uses faces as blocks too.

## Play online

Click to play in your browser: https://marcocesari.github.io/metris

> Served straight from this repo by GitHub Pages — everything (p5 included) is vendored, so
> there are no external requests. Press `Enter` on the title screen to start; browsers block
> audio until you interact with the page, and that keypress is what unmutes the music.

## Features

- **Heads instead of blocks** — every cell is a character head sprite, drawn slightly oversized
  so neighbours touch and the stack reads as one mass of faces
- **A mixed roster in every piece** — a bag randomiser picks the character per *cell*, so no one
  character piles up more than the others (and the NEXT preview shows the exact heads you'll get)
- **Classic Tetris rules** — 7-piece bag, ghost piece, hard drop, lock delay, Nintendo line
  scoring, and a level curve that speeds up gravity every 10 lines
- **Collapse animation** — after a line clear the survivors fall into the gap under gravity
  instead of snapping down
- **Soundtrack** — ground-theme loop, a game-over jingle, and a thud every time a piece locks
- **Self-contained** — p5 lives in `libraries/`, no CDN, no build step

## Controls

| Action        | Key                |
|---------------|--------------------|
| Move          | `←` / `→`          |
| Soft drop     | `↓`                |
| Rotate        | `↑` or `X`         |
| Hard drop     | `Space`            |
| Pause         | `P`                |
| Start/restart | `Enter`            |

Left, right and down auto-repeat when held (DAS).

## Run it locally

`loadImage` is blocked when you open the file directly, so serve the folder:

```sh
python3 -m http.server
# then open http://localhost:8000
```

## Project layout

```
metris/
├── index.html          # loads p5, then src/*.js in order, then sketch.js
├── sketch.js           # preload / setup / draw, game state, DAS, clear animation
├── src/
│   ├── constants.js    # board size, timing, scoring, roster, GAME_VERSION
│   ├── pieces.js       # the 7 tetrominoes, rotation, and the two bag randomisers
│   ├── board.js        # grid, collision, locking, line clears, scoring & level
│   ├── input.js        # keyboard controls
│   ├── audio.js        # music loop, game-over jingle, lock thud
│   ├── render.js       # board, locked cells, current & ghost piece, head sprites
│   └── hud.js          # score, lines, level, next piece
├── assets/
│   ├── heads/          # {name}_head.png — the sprites the game draws
│   ├── music/          # ground loop, game over, drop sfx
│   └── wallpapers/     # full-canvas background
├── libraries/          # vendored p5.min.js
└── pipeline/           # Python asset pipeline (not part of the game)
    ├── make_blocks.py  # cuts a head out of source art → assets/heads/
    ├── sources/        # input art
    ├── reference/      # preview sheets for eyeballing each cut
    └── annotate/       # pen tool for flagging cutout errors
```

## The head pipeline

The hard part of this game isn't Tetris — it's getting a clean, transparent head out of whatever
art a character shows up in. `pipeline/make_blocks.py` does that and writes both the game sprite
and a reference sheet (the O/I/L/T/S pieces rendered with that head) so a bad cut is obvious at a
glance. It has three strategies: flood-fill the flat background and optionally shave the black ink
ring inward (shaving keeps a mustache and eyebrows intact where flood-filling dark pixels would
eat them); trust the alpha of art that's already cut; or GrabCut inside a hand-picked head box,
seeded by colour, for a head sitting in a photographic scene.

To add a character: drop its art in `pipeline/sources/`, add an entry to `CHARACTERS` in
`make_blocks.py`, add its name to `CHARACTERS` in `src/constants.js`, and run:

```sh
python3 pipeline/make_blocks.py      # needs opencv-python, numpy, pillow
```

## Credits

- Code & game design: [marcocesari](https://github.com/marcocesari) and Claude Code (Opus 5)
- Built with [p5.js](https://p5js.org/)
- **Characters, artwork and music** — Mario, Toad, Luigi, Bowser and the Super Mario music are
  the creations of **Nintendo Co., Ltd.** The head sprites are cut from fan-shared artwork.
- Tetris was created by Alexey Pajitnov in 1984.

## Disclaimer

This is a **non-commercial fan project** made for fun and learning. Mario, Toad, Luigi, Bowser and
everything else recognizable on screen are trademarks and copyrights of **Nintendo Co., Ltd.**
TETRIS® is a registered trademark of the **Tetris Holding, LLC**. This project is not affiliated
with, endorsed by, or sponsored by either. All rights to the characters, artwork and music belong
to their respective owners.

If you are a rights holder and would like anything removed, please open an issue and it will be
taken down promptly.

See [LICENSE](LICENSE) for details — the MIT license covers only the original game code, not the
image or audio assets.
