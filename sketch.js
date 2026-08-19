// ── Metris: entry point ──
// Load order (see index.html): constants → pieces → board → input → render → hud → this file.

// Head sprites, keyed by character name (loaded from the PNGs make_blocks.py produces).
let heads = {};

// Full-canvas background image.
let wallpaper = null;

// Live state.
let current = null;
let nextPieceType = null;
let nextPieceChars = null; // the upcoming piece's per-cell characters (also what NEXT previews)

let game = {
  state: 'menu', // 'menu' | 'playing' | 'clearing' | 'paused' | 'gameover'
  score: 0,
  lines: 0,
  level: 0,
};

// Fall / lock timers.
let dropTimer = 0;
let lockTimer = 0;

// Post-clear collapse animation. While set (state 'clearing'), the survivors are easing down
// into the gaps the cleared rows left. { rowShift, fallen, vel, maxFall } — see updateClearing.
let clearAnim = null;

// Held-key auto-repeat (DAS) for left/right/down.
const DAS_DELAY = 10;  // frames before a held direction starts repeating
const DAS_RATE = 3;    // frames between repeats
let dasKey = 0;
let dasTimer = 0;

function preload() {
  for (const name of CHARACTERS) {
    heads[name] = loadImage(`assets/heads/${name}_head.png`);
  }
  wallpaper = loadImage('assets/wallpapers/super_mario_bros_wonder_switch_2_wallpaper.jpg');
}

function setup() {
  const c = createCanvas(windowWidth, CANVAS_H);
  c.parent(document.body);
  imageMode(CORNER);
  frameRate(60);
  textFont('monospace');
}

function windowResized() {
  resizeCanvas(windowWidth, CANVAS_H);
}

// Horizontal offset that centres the fixed-width game layout in the wide canvas.
function gameOffsetX() {
  return Math.max(0, (width - CANVAS_W) / 2);
}

function startGame() {
  makeGrid();
  pieceBag = [];
  charBag = [];
  nextPieceType = nextType();
  nextPieceChars = nextCharacters();
  game.score = 0;
  game.lines = 0;
  game.level = 0;
  game.state = 'playing';
  playMusic();
  spawnPiece();
}

function spawnPiece() {
  // The piece spawns exactly as NEXT previewed it, heads and all; a fresh draw takes its place.
  current = makePiece(nextPieceType, nextPieceChars);
  nextPieceType = nextType();
  nextPieceChars = nextCharacters();
  dropTimer = 0;
  lockTimer = 0;
  // If the fresh piece already overlaps, the stack reached the top: game over.
  if (!pieceFits(current)) { game.state = 'gameover'; playGameoverMusic(); }
}

// Current gravity interval, faster as the level climbs.
function gravityFrames() {
  return Math.max(GRAVITY_MIN, GRAVITY_START - game.level * 4);
}

function softDrop() {
  if (tryMove(current, 0, 1)) game.score += 1; // 1 pt per soft-dropped row
}

function hardDrop() {
  const d = dropDistance(current);
  current.y += d;
  game.score += d * 2; // 2 pts per hard-dropped row
  settlePiece();
}

// Lock the piece, clear lines, score. If anything has to fall into the cleared gaps, play the
// collapse animation first (state 'clearing'); otherwise settle immediately.
function settlePiece() {
  lockPiece(current);
  playDropSound();
  const { cleared, rowShift, maxFall } = clearLines();
  if (cleared > 0) {
    game.score += LINE_SCORES[cleared] * (game.level + 1);
    game.lines += cleared;
    game.level = Math.floor(game.lines / LINES_PER_LEVEL);
  }
  if (maxFall > 0) {
    clearAnim = { rowShift, fallen: 0, vel: 0, maxFall };
    game.state = 'clearing';
    return; // finishSettle() runs when the fall lands (updateClearing)
  }
  finishSettle();
}

// End of a settle: spawn the next piece, or end the game if the stack is topped out. Shared
// by the instant path and the tail of the collapse animation.
function finishSettle() {
  if (topRowFilled()) {
    game.state = 'gameover';
    playGameoverMusic();
    return;
  }
  spawnPiece();
}

// Advance the post-clear collapse one frame. The whole surviving stack falls under a single
// constant gravity, so nearer rows reach their slots first and it reads as a real drop rather
// than a teleport. When the farthest row has landed, hand back to play (or game over).
function updateClearing() {
  clearAnim.vel += CLEAR_FALL_ACCEL;
  clearAnim.fallen += clearAnim.vel;
  if (clearAnim.fallen >= clearAnim.maxFall) {
    clearAnim = null;
    game.state = 'playing';
    finishSettle();
  }
}

function updatePlaying() {
  handleHeldKeys();

  // Gravity.
  const interval = keyIsDown(DOWN_ARROW) ? SOFT_DROP_FRAMES : gravityFrames();
  dropTimer++;
  if (dropTimer >= interval) {
    dropTimer = 0;
    tryMove(current, 0, 1);
  }

  // Lock delay: a resting piece gets a short grace period so it can still be slid.
  // If a last-second slide opens a gap below it, it resumes falling instead of locking —
  // so a block only tops out (game over) if it truly stays at the top.
  if (dropDistance(current) === 0) {
    lockTimer++;
    if (lockTimer >= LOCK_DELAY) settlePiece();
  } else {
    lockTimer = 0;
  }
}

// Auto-repeat for a held left/right/down key.
function handleHeldKeys() {
  let dir = 0;
  if (keyIsDown(LEFT_ARROW)) dir = LEFT_ARROW;
  else if (keyIsDown(RIGHT_ARROW)) dir = RIGHT_ARROW;
  else if (keyIsDown(DOWN_ARROW)) dir = DOWN_ARROW;

  if (dir === 0) { dasKey = 0; return; }
  if (dir !== dasKey) { dasKey = dir; dasTimer = 0; return; } // first press handled by keyPressed

  dasTimer++;
  if (dasTimer >= DAS_DELAY && (dasTimer - DAS_DELAY) % DAS_RATE === 0) {
    if (dir === LEFT_ARROW) tryMove(current, -1, 0);
    else if (dir === RIGHT_ARROW) tryMove(current, 1, 0);
    else if (dir === DOWN_ARROW) softDrop();
  }
}

function draw() {
  background(10, 11, 16);
  drawWallpaper();

  // Centre the fixed-width play area within the full-width canvas.
  push();
  translate(gameOffsetX(), 0);
  drawBoardBackground();
  if (game.state === 'playing' || game.state === 'paused') {
    drawStack();
    if (game.state === 'playing') { updatePlaying(); drawGhost(); drawCurrent(); }
    else { drawCurrent(); }
    drawPanel();
  }
  if (game.state === 'clearing') {
    drawStackFalling();  // draw this frame at its current fall offset...
    updateClearing();    // ...then advance the fall for the next one
    drawPanel();
  }
  if (game.state === 'gameover') { drawStack(); drawPanel(); }
  pop();

  // Overlays span the full canvas width.
  if (game.state === 'menu') drawMenu();
  if (game.state === 'paused') drawOverlay('PAUSED', 'P to resume');
  if (game.state === 'gameover') drawOverlay('GAME OVER', 'Enter to play again');
}

// Draw the wallpaper to cover the whole canvas (scale to fill, centre-crop overflow).
function drawWallpaper() {
  if (!wallpaper) return;
  const scale = Math.max(width / wallpaper.width, height / wallpaper.height);
  const w = wallpaper.width * scale;
  const h = wallpaper.height * scale;
  image(wallpaper, (width - w) / 2, (height - h) / 2, w, h);
}

// ── Overlay screens ──

function drawMenu() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(56);
  text('METRIS', width / 2, height / 2 - 80);
  textSize(18);
  fill(200);
  text('Tetris with Mario-character heads', width / 2, height / 2 - 30);
  textSize(20);
  fill(255);
  text('Press ENTER to start', width / 2, height / 2 + 30);
  textSize(14);
  fill(150);
  text('← → move   ↑/X rotate   ↓ soft drop   Space hard drop   P pause',
    width / 2, height / 2 + 80);
}

function drawOverlay(title, subtitle) {
  noStroke();
  fill(0, 0, 0, 170);
  rect(0, 0, width, height);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(48);
  text(title, width / 2, height / 2 - 20);
  textSize(18);
  fill(200);
  text(subtitle, width / 2, height / 2 + 30);
}
