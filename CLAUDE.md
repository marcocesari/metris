# Metris

Tetris where every cell of every tetromino is a Mario-character's head. Inspired by
Puyo Puyo Tetris, which uses faces as blocks too.

## Two halves of the project

**1. Asset pipeline (Python)** — cuts a character's head out of source art and produces a
clean, transparent head sprite the game can use.

- `make_blocks.py` — the pipeline. For each entry in `CHARACTERS` it cuts the head, saves
  `{name}_head.png` (a square, transparent, game-ready head), and also renders a
  reference sheet `metris_blocks_{name}.png` (the O/I/L/T/S pieces, for eyeballing the cut).
  Two cutout strategies:
  - `cut_flat_background` + `strip_outline` — for flat sticker art on a pale background
    (Mario). Flood-fills the background, then shaves the black ink ring inward (shaving
    rather than flood-filling dark pixels is what keeps the mustache and eyebrows intact).
  - `cut_from_scene` — GrabCut inside a hand-picked head box, seeded by colour (warm tones
    in, foliage/sky/bokeh out) because a white mushroom cap on blown-out white bokeh has no
    luminance edge. Plus `despill()` to kill the green halo the background bleeds onto the rim.
  - Add a character: drop its art in the folder, add an entry to `CHARACTERS`.
- `annotate.html` + `annotate_server.py` — a small pen tool to draw on generated images and
  flag cutout errors visually.
- `preview.html` — quick look at the generated sheets.
- Sources: `mario's_head.jpg` (flat art), `toad's_head.jpg` (3D render in a scene).
- Run: `python3 make_blocks.py` (needs `opencv-python`, `numpy`, `pillow`).

**2. Game (p5.js)** — a playable Tetris that draws each cell as a character head.

- `index.html` — loads `libraries/p5.min.js`, then `src/*.js` in order, then `sketch.js`.
- `sketch.js` — entry point: `preload()` loads the head PNGs, `setup()`/`draw()` run the loop,
  global `game` object holds state (`menu` / `playing` / `paused` / `gameover`).
- `src/`:
  - `constants.js` — board size, cell size, timing, scoring, the character roster.
  - `pieces.js` — the 7 tetrominoes, their rotation states, spawning and rotation.
  - `board.js` — the grid, collision, locking, line clears, scoring/level.
  - `input.js` — keyboard controls.
  - `render.js` — draws the board, locked cells, current/ghost piece, and each head sprite.
  - `hud.js` — score, lines, level, next piece.
- Structural template: `../new_super_mario_bros_2d_all_stars` (same index.html + src/ layout,
  same self-contained p5-in-libraries approach — no CDN).
- Run: serve the folder and open `index.html`, e.g. `python3 -m http.server` then
  visit `http://localhost:8000`. (Opening the file directly can block `loadImage`.)

## Controls

← / → move · ↓ soft drop · ↑ or X rotate · Space hard drop · P pause · C switch character ·
Enter start / restart.

## Conventions

- The game is self-contained: p5 lives in `libraries/`, no external requests.
- Python writes head PNGs to the project root; the game loads them from there.
- Not covered by tests; verify game changes by running it in the browser.
