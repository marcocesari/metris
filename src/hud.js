// ── Side panel: next piece and stats ──

const PANEL_X = MARGIN + BOARD_W + MARGIN;

function drawPanel() {
  const cx = PANEL_X + PANEL_W / 2;

  // Two white boxes: a big one for NEXT + stats, a small one for the version footer.
  const smallBoxH = 60;
  const smallBoxY = BOARD_Y + BOARD_H - smallBoxH;
  const bigBoxH = 430; // shorter than the column: its lower edge sits well above the small box

  stroke(0, 0, 0, 40);
  strokeWeight(2);
  fill(255);
  rect(PANEL_X, BOARD_Y, PANEL_W, bigBoxH, 12);
  rect(PANEL_X, smallBoxY, PANEL_W, smallBoxH, 12);

  // Next piece, previewed in a small framed box.
  fill(40);
  noStroke();
  textAlign(CENTER, BASELINE);
  textSize(18);
  text('NEXT', cx, BOARD_Y + 26);

  const boxY = BOARD_Y + 40;
  const boxH = 4 * CELL;
  noFill();
  stroke(0, 0, 0, 40);
  strokeWeight(2);
  rect(PANEL_X + 10, boxY, PANEL_W - 20, boxH, 8);
  drawNextPiece(PANEL_X + PANEL_W / 2, boxY + boxH / 2);

  // Stats.
  let y = boxY + boxH + 46;
  const stat = (label, value) => {
    fill(120);
    noStroke();
    textAlign(LEFT, BASELINE);
    textSize(15);
    text(label, PANEL_X + 16, y);
    fill(20);
    textAlign(RIGHT, BASELINE);
    textSize(24);
    text(value, PANEL_X + PANEL_W - 16, y + 24);
    y += 62;
  };
  stat('SCORE', game.score);
  stat('LINES', game.lines);
  stat('LEVEL', game.level);

  // Version footer, alone in the small box (a piece is a mix of heads, so there's no single
  // "current character" left to name).
  noStroke();
  fill(150);
  textAlign(CENTER, CENTER);
  textSize(11);
  text(GAME_VERSION, cx, smallBoxY + smallBoxH / 2);
}

// Draw the upcoming piece centred at (cx, cy), with the same per-cell heads it will spawn with.
function drawNextPiece(cx, cy) {
  const shape = PIECES[nextPieceType][0];
  const xs = shape.map((c) => c[0]);
  const ys = shape.map((c) => c[1]);
  const w = Math.max(...xs) - Math.min(...xs) + 1;
  const h = Math.max(...ys) - Math.min(...ys) + 1;
  const s = CELL * 0.8;
  const ox = cx - (w * s) / 2 - Math.min(...xs) * s;
  const oy = cy - (h * s) / 2 - Math.min(...ys) * s;

  shape.forEach(([gx, gy], i) => {
    const character = nextPieceChars[i];
    const head = heads[character];
    if (!head) return;
    // Oversize per character exactly as the board does, so heads that under-fill their sprite
    // (Bowser) don't look shrunken next to the others in a mixed piece.
    const hs = s * headOversize(character);
    const off = (s - hs) / 2;
    image(head, ox + gx * s + off, oy + gy * s + off, hs, hs);
  });
}
