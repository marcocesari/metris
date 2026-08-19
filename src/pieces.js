// ── Tetrominoes ──
// Each piece is defined by its cell offsets in every rotation state. Rotations are
// pre-baked (rather than computed) so shapes match the classic game exactly, including
// the flat I and the fixed O.

const PIECES = {
  I: [
    [[0, 1], [1, 1], [2, 1], [3, 1]],
    [[2, 0], [2, 1], [2, 2], [2, 3]],
    [[0, 2], [1, 2], [2, 2], [3, 2]],
    [[1, 0], [1, 1], [1, 2], [1, 3]],
  ],
  O: [
    [[1, 0], [2, 0], [1, 1], [2, 1]],
  ],
  T: [
    [[1, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [1, 2]],
    [[1, 0], [0, 1], [1, 1], [1, 2]],
  ],
  S: [
    [[1, 0], [2, 0], [0, 1], [1, 1]],
    [[1, 0], [1, 1], [2, 1], [2, 2]],
    [[1, 1], [2, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [1, 1], [1, 2]],
  ],
  Z: [
    [[0, 0], [1, 0], [1, 1], [2, 1]],
    [[2, 0], [1, 1], [2, 1], [1, 2]],
    [[0, 1], [1, 1], [1, 2], [2, 2]],
    [[1, 0], [0, 1], [1, 1], [0, 2]],
  ],
  J: [
    [[0, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [2, 0], [1, 1], [1, 2]],
    [[0, 1], [1, 1], [2, 1], [2, 2]],
    [[1, 0], [1, 1], [0, 2], [1, 2]],
  ],
  L: [
    [[2, 0], [0, 1], [1, 1], [2, 1]],
    [[1, 0], [1, 1], [1, 2], [2, 2]],
    [[0, 1], [1, 1], [2, 1], [0, 2]],
    [[0, 0], [1, 0], [1, 1], [1, 2]],
  ],
};

const PIECE_TYPES = Object.keys(PIECES);

// A shuffled copy of `items` — the refill step of a bag randomiser.
function shuffledBag(items) {
  const bag = [...items];
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

// A "7-bag" randomiser: shuffle all seven types, deal them out, refill when empty.
// This is the modern standard and avoids long droughts of a needed piece.
let pieceBag = [];

function nextType() {
  if (pieceBag.length === 0) pieceBag = shuffledBag(PIECE_TYPES);
  return pieceBag.pop();
}

// The same bag trick for heads. Every cell of every piece draws one character from here, so
// each character comes up exactly once per pass through the roster — plain random picking let
// one character (Bowser, usually) pile up far more than the others.
let charBag = [];

function nextCharacter() {
  if (charBag.length === 0) charBag = shuffledBag(CHARACTERS);
  return charBag.pop();
}

// One character per cell, so a single tetromino is itself a mix of heads.
function nextCharacters(n = 4) {
  return Array.from({ length: n }, nextCharacter);
}

// A live piece: type, one character per cell (parallel to the shape's cell list), rotation
// index, and top-left grid position.
function makePiece(type, characters) {
  return { type, characters, rot: 0, x: 3, y: 0 };
}

// Absolute grid cells a piece currently occupies.
function pieceCells(p) {
  const states = PIECES[p.type];
  const shape = states[p.rot % states.length];
  return shape.map(([cx, cy]) => [p.x + cx, p.y + cy]);
}

// The same cells, each paired with the head it renders as: [x, y, character]. The pairing is
// by position in the shape's cell list, so a rotation can move a head to a different cell of
// the piece — the piece keeps its four characters either way.
function pieceCellsWithChars(p) {
  return pieceCells(p).map(([x, y], i) => [x, y, p.characters[i]]);
}
