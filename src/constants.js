// ── Core constants ──
// Bump on each iteration so you can tell which build is running (shown in the HUD).
const GAME_VERSION = 'v2026-07-23.1';

// ── Board ──
const COLS = 10;
const ROWS = 20;
const CELL = 34;            // on-screen size of one cell, in px (canvas scales to fit)
const HEAD_OVERSIZE = 1.12; // heads draw slightly larger than their cell so neighbours touch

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

// ── Scoring (classic Nintendo scoring, scaled by level) ──
const LINE_SCORES = [0, 100, 300, 500, 800]; // 0,1,2,3,4 lines cleared
const LINES_PER_LEVEL = 10;

// ── Characters (heads produced by make_blocks.py, loaded in preload) ──
const CHARACTERS = ['mario', 'toad'];

// ── Palette: a faint colour backing per piece so piece boundaries stay readable
//    even though every cell is a head. Standard Tetris piece colours. ──
const PIECE_COLORS = {
  I: '#2ec7d6',
  O: '#f2c200',
  T: '#a45cd6',
  S: '#3fce5b',
  Z: '#e5484d',
  J: '#4b7bec',
  L: '#f08d3c',
};

// ── Keycodes ──
const KEY_X = 88;
const KEY_P = 80;
const KEY_C = 67;
