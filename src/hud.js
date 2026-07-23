// ── Side panel: next piece and stats ──

const PANEL_X = MARGIN + BOARD_W + MARGIN;

function drawPanel() {
  const cx = PANEL_X + PANEL_W / 2;

  // Next piece, previewed in a small framed box.
  fill(230);
  noStroke();
  textAlign(CENTER, BASELINE);
  textSize(18);
  text('NEXT', cx, BOARD_Y + 26);

  const boxY = BOARD_Y + 40;
  const boxH = 4 * CELL;
  noFill();
  stroke(255, 255, 255, 60);
  strokeWeight(2);
  rect(PANEL_X + 10, boxY, PANEL_W - 20, boxH, 8);
  drawNextPiece(PANEL_X + PANEL_W / 2, boxY + boxH / 2);

  // Stats.
  let y = boxY + boxH + 46;
  const stat = (label, value) => {
    fill(150);
    textAlign(LEFT, BASELINE);
    textSize(15);
    text(label, PANEL_X + 16, y);
    fill(255);
    textAlign(RIGHT, BASELINE);
    textSize(24);
    text(value, PANEL_X + PANEL_W - 16, y + 24);
    y += 62;
  };
  stat('SCORE', game.score);
  stat('LINES', game.lines);
  stat('LEVEL', game.level);

  // Character + version footer.
  fill(150);
  textAlign(CENTER, BASELINE);
  textSize(14);
  text(game.character.toUpperCase() + '  (C to switch)', cx, BOARD_Y + BOARD_H - 24);
  fill(90);
  textSize(11);
  text(GAME_VERSION, cx, BOARD_Y + BOARD_H - 6);
}

// Draw the upcoming piece centred at (cx, cy), using its own colour + the current head.
function drawNextPiece(cx, cy) {
  const shape = PIECES[nextPieceType][0];
  const xs = shape.map((c) => c[0]);
  const ys = shape.map((c) => c[1]);
  const w = Math.max(...xs) - Math.min(...xs) + 1;
  const h = Math.max(...ys) - Math.min(...ys) + 1;
  const s = CELL * 0.8;
  const ox = cx - (w * s) / 2 - Math.min(...xs) * s;
  const oy = cy - (h * s) / 2 - Math.min(...ys) * s;

  const head = heads[game.character];
  for (const [gx, gy] of shape) {
    const px = ox + gx * s;
    const py = oy + gy * s;
    noStroke();
    const col = color(PIECE_COLORS[nextPieceType]);
    col.setAlpha(115);
    fill(col);
    rect(px + 1, py + 1, s - 2, s - 2, 5);
    if (head) image(head, px, py, s, s);
  }
}
