// ── Core constants ──
// Bump on each iteration so you can tell which build is running (shown in the HUD).
const GAME_VERSION = 'v2026-07-30.2';

// ── Board ──
const COLS = 10;
const ROWS = 20;
const CELL = 34;            // on-screen size of one cell, in px (canvas scales to fit)
const HEAD_OVERSIZE = 1.12; // heads draw slightly larger than their cell so neighbours touch
// Per-character override for heads whose silhouette doesn't fill its square sprite. Bowser's
// face is tall and narrow (only ~0.66 of the sprite wide), so at the default oversize it never
// reaches its neighbours sideways; scaling it up fills the cell width (and, being uniform,
// makes it overlap up/down more — the intended "bigger, touching" look).
const HEAD_OVERSIZE_BY_CHAR = { bowser: 1.5 };
function headOversize(character) {
  return HEAD_OVERSIZE_BY_CHAR[character] || HEAD_OVERSIZE;
}

// Layout: playfield on the left, a side panel (next piece + stats) on the right.
const PANEL_W = 6 * CELL;
const MARGIN = CELL;
const BOARD_W = COLS * CELL;
const BOARD_H = ROWS * CELL;
const CANVAS_W = MARGIN + BOARD_W + MARGIN + PANEL_W + MARGIN;
const CANVAS_H = MARGIN + BOARD_H + MARGIN;
const BOARD_X = MARGIN;
const BOARD_Y = MARGIN;

// ── Timing (frames at 60fps) ──
const GRAVITY_START = 48;   // frames per automatic drop at level 0
const GRAVITY_MIN = 6;      // fastest fall (highest level)
const SOFT_DROP_FRAMES = 3; // fall interval while holding ↓
const LOCK_DELAY = 30;      // grace frames after landing before a piece locks
const CLEAR_FALL_ACCEL = 0.05; // gravity (cells/frame²) for the post-line-clear collapse fall

// ── Scoring (classic Nintendo scoring, scaled by level) ──
const LINE_SCORES = [0, 100, 300, 500, 800]; // 0,1,2,3,4 lines cleared
const LINES_PER_LEVEL = 10;

// ── Characters (heads produced by make_blocks.py, loaded in preload) ──
// Every cell is just a head, and each cell picks its own character from a bag randomiser
// (see nextCharacter in pieces.js), so a piece is a mix of heads and no character dominates.
const CHARACTERS = ['mario', 'toad', 'luigi', 'bowser'];

// ── Keycodes ──
const KEY_X = 88;
const KEY_P = 80;
