// ── The playfield grid and the rules that act on it ──
// A cell is either null (empty) or a character name — the head it renders as, frozen when
// the piece locked, so the stack keeps the mix of heads each piece fell with.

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

// Stamp the piece into the grid, each cell remembering the character it locked as.
function lockPiece(p) {
  for (const [x, y, character] of pieceCellsWithChars(p)) {
    if (y >= 0) grid[y][x] = character;
  }
}

// True once the stack reaches the very top row of the board.
function topRowFilled() {
  return grid[0].some((c) => c !== null);
}

// Remove full rows and collapse the stack. Returns what the caller needs to animate the
// fall instead of teleporting the survivors: how many rows were cleared, and for every row
// of the NEW grid how many rows its content dropped (`rowShift`), plus the farthest any
// occupied row falls (`maxFall`, the length of the animation). The grid itself is already
// left in its final, settled state — the animation is purely a visual offset on top of it.
function clearLines() {
  const fullRows = new Set();
  for (let y = 0; y < ROWS; y++) if (grid[y].every((c) => c !== null)) fullRows.add(y);
  if (fullRows.size === 0) return { cleared: 0, rowShift: null, maxFall: 0 };

  const newGrid = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
  const rowShift = Array(ROWS).fill(0);
  let target = ROWS - 1;
  for (let y = ROWS - 1; y >= 0; y--) {
    if (fullRows.has(y)) continue;   // cleared row: drop it
    newGrid[target] = grid[y];       // surviving row settles into `target`...
    rowShift[target] = target - y;   // ...having fallen this many rows (0 if it didn't move)
    target--;
  }

  // Farthest any *occupied* row falls sets the animation length. Empty rows shift too, but
  // moving nothing is invisible, so they must not stretch it out.
  let maxFall = 0;
  for (let y = 0; y < ROWS; y++)
    if (rowShift[y] > maxFall && newGrid[y].some((c) => c !== null)) maxFall = rowShift[y];

  grid = newGrid;
  return { cleared: fullRows.size, rowShift, maxFall };
}
