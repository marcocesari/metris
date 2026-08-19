// ── Drawing ──
// Every filled cell is just a character head — nothing drawn behind it.

// Draw one head at grid cell (gx, gy), rendered as `character`. `alpha` dims the ghost.
function drawCell(gx, gy, character, alpha = 255) {
  const px = BOARD_X + gx * CELL;
  const py = BOARD_Y + gy * CELL;

  // The head, drawn slightly oversized and centred so neighbours overlap.
  const head = heads[character];
  if (head) {
    const s = CELL * headOversize(character);
    const off = (CELL - s) / 2;
    if (alpha < 255) tint(255, alpha);
    image(head, px + off, py + off, s, s);
    if (alpha < 255) noTint();
  }
}

function drawBoardBackground() {
  noStroke();
  fill(18, 20, 28);
  rect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);

  // Checkerboard chart: one square per cell, each sized to the head's footprint
  // (heads draw oversized) so a head sits fully inside its square without poking out.
  const s = CELL * HEAD_OVERSIZE;
  const off = (CELL - s) / 2;
  strokeWeight(1);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if ((x + y) % 2 === 0) fill(255, 255, 255, 10);
      else                   fill(255, 255, 255, 4);
      stroke(255, 255, 255, 20);
      rect(BOARD_X + x * CELL + off, BOARD_Y + y * CELL + off, s, s);
    }
  }

  noFill();
  stroke(255, 255, 255, 60);
  strokeWeight(2);
  rect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
}

function drawStack() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (grid[y][x]) drawCell(x, y, grid[y][x]); // grid stores the cell's character
    }
  }
}

// Draw the stack mid-collapse: each row sits `remaining` cells above its final slot and eases
// down to it as `clearAnim.fallen` grows. Rows that didn't move (remaining 0) draw at rest.
// drawCell takes a fractional row, so the offset is a smooth slide rather than a jump.
function drawStackFalling() {
  for (let y = 0; y < ROWS; y++) {
    const remaining = Math.max(0, clearAnim.rowShift[y] - clearAnim.fallen);
    for (let x = 0; x < COLS; x++) {
      if (grid[y][x]) drawCell(x, y - remaining, grid[y][x]);
    }
  }
}

function drawGhost() {
  const d = dropDistance(current);
  if (d === 0) return;
  for (const [x, y, character] of pieceCellsWithChars({ ...current, y: current.y + d })) {
    if (y >= 0) drawCell(x, y, character, 70);
  }
}

function drawCurrent() {
  for (const [x, y, character] of pieceCellsWithChars(current)) {
    if (y >= 0) drawCell(x, y, character);
  }
}
