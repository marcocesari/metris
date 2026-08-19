// ── Background music ──
// A plain HTML5 <audio> element keeps the game self-contained (no p5.sound to vendor).
// Browsers block autoplay until a user gesture, so playback is kicked off from startGame(),
// which runs inside the ENTER keypress handler — a genuine gesture.

const bgMusic = new Audio('assets/music/music_ground.mp3');
bgMusic.loop = true;
bgMusic.volume = 0.5;

// Played once when the player tops out and the game ends.
const gameoverMusic = new Audio('assets/music/music_gameover.mp3');
gameoverMusic.volume = 0.5;

// Short thud played every time a piece locks into the stack (hard drop or natural landing).
// Quieter than the music so a fast stack of locks doesn't drown out the loop.
const dropSound = new Audio('assets/music/sfx_drop.wav');
dropSound.volume = 0.35;

// Start (or resume) the loop from the top.
function playMusic() {
  gameoverMusic.pause();
  bgMusic.currentTime = 0;
  bgMusic.play().catch(() => {}); // ignore autoplay rejection; a later gesture will start it
}

function resumeMusic() {
  bgMusic.play().catch(() => {});
}

function pauseMusic() {
  bgMusic.pause();
}

// Rewind before playing so locks in quick succession each retrigger the thud rather than
// being swallowed while the previous one is still running.
function playDropSound() {
  dropSound.currentTime = 0;
  dropSound.play().catch(() => {});
}

// Stop the background loop and play the game-over jingle from the top.
function playGameoverMusic() {
  bgMusic.pause();
  gameoverMusic.currentTime = 0;
  gameoverMusic.play().catch(() => {});
}
