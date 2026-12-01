// Shot presets for screenshots: `?shot=play`, `?shot=wave`, `?shot=over`
// or `?shot=title` set up a fixed scene so a screenshot shows the game at
// its best. Plain play (no parameter) is untouched and fully playable.
import { CONFIG, PHASE } from './config.js';
import { KIND } from './world.js';

// A deterministic little scene: embers mid-fall, a cinder, a firefly.
function seedScene(world, score, wave, lives, combo) {
  const s = world.state;
  s.phase = PHASE.PLAYING;
  s.score = score;
  s.wave = wave;
  s.lives = lives;
  s.combo = combo;
  s.catchesThisWave = 6;
  s.keeperX = CONFIG.width / 2 - 40;
  s.items = [
    { kind: KIND.EMBER, x: 300, y: 120, vy: 150, vx: 10, r: 11, drift: 0.8, seed: 0.4 },
    { kind: KIND.EMBER, x: 480, y: 220, vy: 165, vx: -8, r: 11, drift: 0.6, seed: 1.9 },
    { kind: KIND.EMBER, x: 620, y: 90, vy: 140, vx: 5, r: 11, drift: 1.0, seed: 2.7 },
    { kind: KIND.EMBER, x: 700, y: 300, vy: 175, vx: -12, r: 11, drift: 0.5, seed: 4.1 },
    { kind: KIND.EMBER, x: 180, y: 260, vy: 150, vx: 14, r: 11, drift: 0.9, seed: 5.3 },
    { kind: KIND.CINDER, x: 560, y: 150, vy: 190, vx: -15, r: 13, drift: 0, seed: 1.2 },
    { kind: KIND.CINDER, x: 380, y: 60, vy: 200, vx: 10, r: 13, drift: 0, seed: 3.3 },
    { kind: KIND.FIREFLY, x: 760, y: 180, vy: 95, vx: 0, r: 10, drift: 60, seed: 0.9 },
  ];
  s.particles = [];
  s.floats = [{ x: 480, y: 200, text: '+20', life: 0.9, color: '#ffd76a' }];
}

// Apply the ?shot= preset to a world that is otherwise fresh. Returns
// true when a preset was applied.
export function applyShotPreset(world, params) {
  const shot = params.get('shot');
  if (!shot) return false;
  const s = world.state;
  if (shot === 'title') {
    s.phase = PHASE.TITLE;
    return true;
  }
  if (shot === 'play') {
    seedScene(world, 1250, 3, 2, 8);
    return true;
  }
  if (shot === 'wave') {
    seedScene(world, 2310, 5, 3, 12);
    s.waveBannerTimer = CONFIG.wave.bannerSeconds;
    return true;
  }
  if (shot === 'over') {
    seedScene(world, 1840, 4, 0, 0);
    s.floats = []; // keep the panel text clean
    s.phase = PHASE.OVER;
    s.finalScore = 1840;
    s.finalWave = 4;
    s.bestCombo = 16;
    s.newBest = true;
    world.best = 1840;
    return true;
  }
  return false;
}
