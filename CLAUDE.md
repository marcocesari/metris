# Metris

Tetris where every cell of every tetromino is a Mario-character's head. Inspired by
Puyo Puyo Tetris, which uses faces as blocks too.

## Layout

```
index.html  sketch.js  style.css  manifest.webmanifest   the p5.js game (deployable at root)
libraries/p5.min.js                                       vendored p5 — no CDN
src/*.js                                                  game modules
assets/heads/{name}_head.png                              game-consumed head sprites
assets/music/                                             music_ground, music_gameover, sfx_drop
assets/wallpapers/                                        full-canvas background image
pipeline/                                                 asset generation, kept out of the game
  make_blocks.py
  sources/       input art (bowser_head.jpg; mario's_head.jpg is the unused old flat Mario)
  reference/     eyeball-only preview sheets + tetris_examples.jpg + preview.html
  annotate/      annotate.html + annotate_server.py (pen tool for flagging cutout errors)
```

## Two halves of the project

**1. Asset pipeline (Python, `pipeline/`)** — cuts a character's head out of source art and
produces a clean, transparent head sprite the game can use.

- `pipeline/make_blocks.py` — the pipeline. Paths resolve relative to the file, so it runs from
  any working directory: reads `pipeline/sources/`, writes the game sprite `{name}_head.png` to
  `assets/heads/`, and a reference sheet `metris_blocks_{name}.png` (the O/I/L/T/S pieces, for
  eyeballing the cut) to `pipeline/reference/`. A character whose source art is missing is
  skipped with a message. Two cutout strategies:
  - `cut_flat_background` (+ optional `strip_outline`) — for flat art on a pale background.
    Flood-fills the background away; `strip_outline` then shaves the black ink ring inward
    (shaving rather than flood-filling dark pixels is what keeps a mustache and eyebrows
    intact). Bowser uses the flood-fill alone — he has no ink ring, so shaving would eat his
    snout and horns.
  - `load_precut` — for art already cut to a transparent PNG (Mario, Toad, Luigi): trust its
    own alpha, let `finish()` crop and square it. Its `src` is the game sprite itself, so the
    write-back is idempotent.
  - `cut_from_scene` — GrabCut inside a hand-picked head box, seeded by colour (warm tones
    in, foliage/sky/bokeh out) because a white mushroom cap on blown-out white bokeh has no
    luminance edge. Plus `despill()` to kill the green halo the background bleeds onto the rim.
    Toad used this before it was replaced by a hand-cut PNG; kept for future scene characters.
  - Add a character: drop its art in `pipeline/sources/`, add an entry to `CHARACTERS`, and add
    its name to `CHARACTERS` in `src/constants.js` so the game loads it too.
- `pipeline/annotate/` — a small pen tool to draw on generated images and flag cutout errors.
- `pipeline/reference/preview.html` — quick look at the generated sheets.
- Sources: only Bowser has real source art in `sources/`. Mario, Toad and Luigi each point
  `src` at their own pre-cut game sprite (`assets/heads/{name}_head.png`), which the pipeline
  squares in place and builds a sheet from. (`mario's_head.jpg`, the old flat art, is unused.)
- Run: `python3 pipeline/make_blocks.py` (needs `opencv-python`, `numpy`, `pillow`).

**2. Game (p5.js)** — a playable Tetris that draws each cell as a character head.

- `index.html` — loads `libraries/p5.min.js`, then `src/*.js` in order, then `sketch.js`.
- `sketch.js` — entry point: `preload()` loads the head PNGs and the wallpaper, `setup()`/
  `draw()` run the loop, global `game` object holds state (`menu` / `playing` / `clearing` /
  `paused` / `gameover`). Also owns the held-key auto-repeat (DAS) and the post-line-clear
  collapse animation.
- `src/`:
  - `constants.js` — board size, cell size, timing, scoring, the character roster, and
    `GAME_VERSION` (bump it each iteration; the HUD shows it so you can tell builds apart).
  - `pieces.js` — the 7 tetrominoes, their rotation states, spawning and rotation, plus the
    two bag randomisers (one for piece types, one for per-cell characters).
  - `board.js` — the grid, collision, locking, line clears, scoring/level.
  - `input.js` — keyboard controls.
  - `audio.js` — background loop, game-over jingle, and the piece-lock thud, on plain
    HTML5 `Audio` elements (no p5.sound to vendor). Autoplay is blocked until a gesture, so
    playback starts from `startGame()`, which runs inside the ENTER keypress.
  - `render.js` — draws the board, locked cells, current/ghost piece, and each head sprite.
  - `hud.js` — score, lines, level, next piece.
- Structural template: `../new_super_mario_bros_2d_all_stars` (same index.html + src/ layout,
  same self-contained p5-in-libraries approach — no CDN).
- Run: serve the folder and open `index.html`, e.g. `python3 -m http.server` then
  visit `http://localhost:8000`. (Opening the file directly can block `loadImage`.)

## Controls

← / → move · ↓ soft drop · ↑ or X rotate · Space hard drop · P pause · Enter start / restart.

There's no character switch: every *cell* draws its own character from a bag randomiser, so a
single tetromino is already a mix of heads and the stack is a mix of everyone. The bag (rather
than plain random picking) is what stops one character piling up far more than the others.

## Conventions

- The game is self-contained: p5 lives in `libraries/`, no external requests.
- The pipeline writes head PNGs to `assets/heads/`; the game loads them from there.
- Roster (`CHARACTERS` in both `pipeline/make_blocks.py` and `src/constants.js`): mario, toad,
  luigi, bowser. The two lists have to agree — the pipeline cuts the sprite, the game loads it.
- `index.html` tags its `src/*.js` with a `?v=N` cache-buster; bump it when a stale cached
  script would confuse testing.
- Not covered by tests; verify game changes by running it in the browser.
