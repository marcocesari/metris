// ── Metris: entry point ──
// Load order (see index.html): constants → pieces → board → input → render → hud → this file.

// Head sprites, keyed by character name (loaded from the PNGs make_blocks.py produces).
let heads = {};

// Live state.
let current = null;
let nextPieceType = null;

let game = {
  state: 'menu', // 'menu' | 'playing' | 'paused' | 'gameover'
  character: CHARACTERS[0],
  score: 0,
  lines: 0,
  level: 0,
};

// Fall / lock timers.
let dropTimer = 0;
let lockTimer = 0;
let landed = false;

// Held-key auto-repeat (DAS) for left/right/down.
const DAS_DELAY = 10;  // frames before a held direction starts repeating
const DAS_RATE = 3;    // frames between repeats
let dasKey = 0;
let dasTimer = 0;

function preload() {
  for (const name of CHARACTERS) {
    heads[name] = loadImage(`${name}_head.png`);
  }
}

function setup() {
  const c = createCanvas(CANVAS_W, CANVAS_H);
  c.parent(document.body);
  imageMode(CORNER);
  frameRate(60);
  textFont('monospace');
}

function startGame() {
  makeGrid();
  pieceBag = [];
  nextPieceType = nextType();
  game.score = 0;
  game.lines = 0;
  game.level = 0;
  game.state = 'playing';
  spawnPiece();
}

function spawnPiece() {
  current = makePiece(nextPieceType);
  nextPieceType = nextType();
  dropTimer = 0;
  lockTimer = 0;
  landed = false;
  // If the fresh piece already overlaps, the stack reached the top: game over.
  if (!pieceFits(current)) game.state = 'gameover';
}

function cycleCharacter() {
  const i = CHARACTERS.indexOf(game.character);
  game.character = CHARACTERS[(i + 1) % CHARACTERS.length];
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

// Lock the piece, clear lines, score, and spawn the next one.
function settlePiece() {
  lockPiece(current);
  const cleared = clearLines();
  if (cleared > 0) {
    game.score += LINE_SCORES[cleared] * (game.level + 1);
    game.lines += cleared;
    game.level = Math.floor(game.lines / LINES_PER_LEVEL);
  }
  spawnPiece();
}

function updatePlaying() {
  handleHeldKeys();

  // Gravity.
  const interval = keyIsDown(DOWN_ARROW) ? SOFT_DROP_FRAMES : gravityFrames();
  dropTimer++;
  if (dropTimer >= interval) {
    dropTimer = 0;
    if (!tryMove(current, 0, 1)) landed = true;
  }

  // Lock delay: a landed piece gets a short grace period (so it can still be slid),
  // but locks once the timer runs out or it can no longer fall.
  if (landed || dropDistance(current) === 0) {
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

  drawBoardBackground();
  if (game.state === 'playing' || game.state === 'paused') {
    drawStack();
    if (game.state === 'playing') { updatePlaying(); drawGhost(); drawCurrent(); }
    else { drawCurrent(); }
    drawPanel();
  }

  if (game.state === 'menu') drawMenu();
  if (game.state === 'paused') drawOverlay('PAUSED', 'P to resume');
  if (game.state === 'gameover') { drawStack(); drawPanel(); drawOverlay('GAME OVER', 'Enter to play again'); }
}

// ── Overlay screens ──

function drawMenu() {
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(56);
  text('METRIS', CANVAS_W / 2, CANVAS_H / 2 - 80);
  textSize(18);
  fill(200);
  text('Tetris with Mario heads', CANVAS_W / 2, CANVAS_H / 2 - 30);
  textSize(20);
  fill(255);
  text('Press ENTER to start', CANVAS_W / 2, CANVAS_H / 2 + 30);
  textSize(14);
  fill(150);
  text('← → move   ↑/X rotate   ↓ soft drop   Space hard drop   P pause   C character',
    CANVAS_W / 2, CANVAS_H / 2 + 80);
}

function drawOverlay(title, subtitle) {
  noStroke();
  fill(0, 0, 0, 170);
  rect(0, 0, CANVAS_W, CANVAS_H);
  fill(255);
  textAlign(CENTER, CENTER);
  textSize(48);
  text(title, CANVAS_W / 2, CANVAS_H / 2 - 20);
  textSize(18);
  fill(200);
  text(subtitle, CANVAS_W / 2, CANVAS_H / 2 + 30);
}
