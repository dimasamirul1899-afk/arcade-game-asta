// EMBERFALL main loop: wire input, world, sound and renderer together.
// Runs on requestAnimationFrame with a clamped delta so a tab switch
// never fast-forwards the night.
import { CONFIG, PHASE } from './config.js';
import { Input } from './input.js';
import { SoundBank } from './audio.js';
import { World } from './world.js';
import { Renderer } from './render.js';
import { applyShotPreset } from './shots.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.width;
canvas.height = CONFIG.height;

const input = new Input(canvas);
const sounds = new SoundBank();
const world = new World();
const renderer = new Renderer(canvas);

const shotMode = applyShotPreset(world, new URLSearchParams(window.location.search));

let last = performance.now();
let time = 0;

function playSound(name, detail) {
  switch (name) {
    case 'ember':
      sounds.catchEmber(detail?.comboStep ?? 1);
      break;
    case 'firefly':
      sounds.catchFirefly();
      break;
    case 'hit':
      sounds.hitCinder();
      break;
    case 'wave':
      sounds.waveClear();
      break;
    case 'over':
      sounds.gameOver();
      break;
    default:
      break;
  }
}

function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  time += dt;
  const s = world.state;

  // One-shot actions.
  if (input.pressedStart) {
    sounds.unlock();
    if (s.phase === PHASE.TITLE || s.phase === PHASE.OVER) world.startRun();
    else if (s.phase === PHASE.PAUSED) s.phase = PHASE.PLAYING;
  }
  if (input.pressedPause && (s.phase === PHASE.PLAYING || s.phase === PHASE.PAUSED)) {
    s.phase = s.phase === PHASE.PLAYING ? PHASE.PAUSED : PHASE.PLAYING;
  }
  if (input.pressedMute) {
    s.muted = sounds.toggleMute();
  }
  if (input.clicked) {
    sounds.unlock();
    if (!shotMode && (s.phase === PHASE.TITLE || s.phase === PHASE.OVER)) world.startRun();
    else if (s.phase === PHASE.PAUSED) s.phase = PHASE.PLAYING;
  }

  // Shot presets freeze the scene for the screenshot; the game still
  // renders and the HUD stays readable.
  if (!shotMode) {
    const events = world.update(dt, input.axis(), input.mouseX);
    for (const ev of events) playSound(ev.sound, ev);
  } else if (s.phase === PHASE.PLAYING) {
    // Let particles drift a touch so the still reads alive, but hold the
    // preset items in place.
    s.elapsed += dt;
  }

  renderer.draw(s, world.best, time, shotMode);
  input.consume();
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
