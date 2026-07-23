// ── The playfield grid and the rules that act on it ──
// A cell is either null (empty) or a piece-type letter (its colour comes from PIECE_COLORS).

let grid = [];

function makeGrid() {
  grid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

// Is this cell free? Anything off the sides or the bottom, or already filled, is not.
function cellFree(x, y) {
  if (x < 0 || x >= COLS || y >= ROWS) return false;
  if (y < 0) return true; // above the top is allowed (pieces spawn partly off-screen)
  return grid[y][x] === null;
}

// Can the piece sit at its current position without overlapping anything?
function pieceFits(p) {
  return pieceCells(p).every(([x, y]) => cellFree(x, y));
}

// Try a move by (dx, dy) and/or rotation; commit only if it fits.
function tryMove(p, dx, dy, drot = 0) {
  const moved = { ...p, x: p.x + dx, y: p.y + dy, rot: p.rot + drot };
  if (pieceFits(moved)) {
    Object.assign(p, moved);
    return true;
  }
  return false;
}

// Rotation with simple wall kicks: if a spin is blocked, nudge sideways and retry.
function tryRotate(p) {
  for (const dx of [0, -1, 1, -2, 2]) {
    if (tryMove(p, dx, 0, 1)) return true;
  }
  return false;
}

// Where the piece would land if hard-dropped — used for the ghost and Space.
function dropDistance(p) {
  let d = 0;
  while (pieceFits({ ...p, y: p.y + d + 1 })) d++;
  return d;
}

// Stamp the piece into the grid.
function lockPiece(p) {
  for (const [x, y] of pieceCells(p)) {
    if (y >= 0) grid[y][x] = p.type;
  }
}

// Remove full rows, dropping everything above down. Returns the count cleared.
function clearLines() {
  let cleared = 0;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (grid[y].every((c) => c !== null)) {
      grid.splice(y, 1);
      grid.unshift(Array(COLS).fill(null));
      cleared++;
      y++; // re-check the row that just fell into this slot
    }
  }
  return cleared;
}
