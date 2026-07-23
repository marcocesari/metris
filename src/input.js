// ── Keyboard controls ──
// p5 calls keyPressed() once per key-down. Held-key repeat for left/right/down is
// handled in the main loop (see sketch.js) so movement auto-repeats smoothly.

function keyPressed() {
  // Start / restart from the menu or game-over screen.
  if (game.state === 'menu' || game.state === 'gameover') {
    if (keyCode === ENTER || keyCode === RETURN) startGame();
    if (keyCode === KEY_C) cycleCharacter();
    return false;
  }

  if (game.state === 'playing') {
    if (keyCode === LEFT_ARROW) tryMove(current, -1, 0);
    else if (keyCode === RIGHT_ARROW) tryMove(current, 1, 0);
    else if (keyCode === UP_ARROW || keyCode === KEY_X) tryRotate(current);
    else if (keyCode === DOWN_ARROW) softDrop();
    else if (keyCode === 32) hardDrop();          // Space
    else if (keyCode === KEY_P) game.state = 'paused';
    else if (keyCode === KEY_C) cycleCharacter();
    return false; // swallow arrows/space so the page doesn't scroll
  }

  if (game.state === 'paused') {
    if (keyCode === KEY_P || keyCode === ENTER) game.state = 'playing';
    return false;
  }
}
