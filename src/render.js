// ── Drawing ──
// Every filled cell is a character head. A faint colour backing per piece keeps piece
// shapes readable even when heads of the same character sit side by side.

// Draw one head at grid cell (gx, gy). `type` gives the colour backing; `alpha` dims
// the ghost preview.
function drawCell(gx, gy, type, alpha = 255) {
  const px = BOARD_X + gx * CELL;
  const py = BOARD_Y + gy * CELL;

  // Colour backing.
  noStroke();
  const c = color(PIECE_COLORS[type] || '#888');
  c.setAlpha(alpha * 0.45);
  fill(c);
  rect(px + 1, py + 1, CELL - 2, CELL - 2, 6);

  // The head, drawn slightly oversized and centred so neighbours overlap.
  const head = heads[game.character];
  if (head) {
    const s = CELL * HEAD_OVERSIZE;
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

  // Faint grid lines.
  stroke(255, 255, 255, 12);
  strokeWeight(1);
  for (let x = 1; x < COLS; x++) line(BOARD_X + x * CELL, BOARD_Y, BOARD_X + x * CELL, BOARD_Y + BOARD_H);
  for (let y = 1; y < ROWS; y++) line(BOARD_X, BOARD_Y + y * CELL, BOARD_X + BOARD_W, BOARD_Y + y * CELL);

  noFill();
  stroke(255, 255, 255, 60);
  strokeWeight(2);
  rect(BOARD_X, BOARD_Y, BOARD_W, BOARD_H);
}

function drawStack() {
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      if (grid[y][x]) drawCell(x, y, grid[y][x]);
    }
  }
}

function drawGhost() {
  const d = dropDistance(current);
  if (d === 0) return;
  for (const [x, y] of pieceCells({ ...current, y: current.y + d })) {
    if (y >= 0) drawCell(x, y, current.type, 70);
  }
}

function drawCurrent() {
  for (const [x, y] of pieceCells(current)) {
    if (y >= 0) drawCell(x, y, current.type);
  }
}
