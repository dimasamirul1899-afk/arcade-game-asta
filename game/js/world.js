// World: the whole game state and its rules. No drawing here — render.js
// reads this state. Entities are plain objects so a shot preset can build
// any scene by writing fields directly (see shots.js).
import { CONFIG, PHASE } from './config.js';

// Kinds of falling things.
export const KIND = Object.freeze({ EMBER: 'ember', CINDER: 'cinder', FIREFLY: 'firefly' });

export function freshState() {
  return {
    phase: PHASE.TITLE,
    score: 0,
    lives: CONFIG.keeper.startLives,
    wave: 1,
    combo: 0, // consecutive ember catches since the last miss
    catchesThisWave: 0,
    bestCombo: 0,
    keeperX: CONFIG.width / 2,
    keeperTargetX: null, // mouse target, null while keys drive
    items: [], // {kind, x, y, vy, vx, r, drift, seed}
    particles: [], // {x, y, vx, vy, life, maxLife, color, size}
    floats: [], // {x, y, text, life, color}
    spawnTimer: 0.4,
    fireflyTimer: 4,
    waveBannerTimer: 0,
    graceTimer: 0, // invulnerability after a cinder hit
    shake: 0,
    elapsed: 0,
    finalScore: 0,
    finalWave: 0,
    muted: false,
    newBest: false,
  };
}

export class World {
  constructor() {
    this.state = freshState();
    this.best = 0;
    try {
      this.best = Number(window.localStorage.getItem('emberfall-best') ?? 0) || 0;
    } catch {
      this.best = 0;
    }
  }

  startRun() {
    const keepBest = this.best;
    this.state = freshState();
    this.best = keepBest;
    this.state.phase = PHASE.PLAYING;
    this.state.waveBannerTimer = CONFIG.wave.bannerSeconds;
  }

  // ---- spawning -------------------------------------------------------

  _rand(min, max) {
    return min + Math.random() * (max - min);
  }

  _spawnOne() {
    const s = this.state;
    const wave = s.wave;
    const cinderChance = Math.min(
      CONFIG.cinder.maxChance,
      CONFIG.cinder.baseChance + (wave - 1) * CONFIG.cinder.chancePerWave,
    );
    const roll = Math.random();
    const x = this._rand(30, CONFIG.width - 30);
    if (roll < cinderChance) {
      s.items.push({
        kind: KIND.CINDER,
        x,
        y: -20,
        vy: CONFIG.cinder.baseFall + (wave - 1) * CONFIG.cinder.fallPerWave + this._rand(0, 50),
        vx: this._rand(-25, 25),
        r: CONFIG.cinder.radius,
        drift: 0,
        seed: Math.random() * Math.PI * 2,
      });
      return;
    }
    s.items.push({
      kind: KIND.EMBER,
      x,
      y: -20,
      vy: CONFIG.ember.baseFall + (wave - 1) * CONFIG.ember.fallPerWave + this._rand(0, 60),
      vx: this._rand(-18, 18),
      r: CONFIG.ember.radius,
      drift: this._rand(0.4, 1.1),
      seed: Math.random() * Math.PI * 2,
    });
  }

  _spawnFirefly() {
    const s = this.state;
    s.items.push({
      kind: KIND.FIREFLY,
      x: this._rand(60, CONFIG.width - 60),
      y: -20,
      vy: CONFIG.firefly.fall,
      vx: 0,
      r: CONFIG.firefly.radius,
      drift: CONFIG.firefly.drift,
      seed: Math.random() * Math.PI * 2,
    });
  }

  // ---- scoring --------------------------------------------------------

  _multiplier() {
    return Math.min(CONFIG.combo.maxMultiplier, 1 + Math.floor(this.state.combo / CONFIG.combo.step));
  }

  _addFloat(x, y, text, color) {
    this.state.floats.push({ x, y, text, life: 1, color });
  }

  _burst(x, y, color, count) {
    const s = this.state;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = this._rand(40, 190);
      s.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        life: 1,
        maxLife: this._rand(0.35, 0.8),
        color,
        size: this._rand(2, 4.5),
      });
    }
  }

  _catchEmber(item) {
    const s = this.state;
    s.combo += 1;
    s.bestCombo = Math.max(s.bestCombo, s.combo);
    const mult = this._multiplier();
    const gained = CONFIG.ember.points * mult;
    s.score += gained;
    s.catchesThisWave += 1;
    this._burst(item.x, item.y, '#ffb347', CONFIG.particleBurst);
    this._addFloat(item.x, item.y - 14, `+${gained}`, mult > 1 ? '#ffd76a' : '#ffe9b0');
    if (s.catchesThisWave >= CONFIG.wave.catchesToAdvance) this._advanceWave();
    return { sound: 'ember', comboStep: Math.min(mult, CONFIG.combo.maxMultiplier) };
  }

  _catchFirefly(item) {
    const s = this.state;
    s.score += CONFIG.firefly.points;
    this._burst(item.x, item.y, '#ffe14d', CONFIG.particleBurst + 6);
    this._addFloat(item.x, item.y - 14, `+${CONFIG.firefly.points} FIREFLY!`, '#ffe14d');
    return { sound: 'firefly' };
  }

  _hitCinder(item) {
    const s = this.state;
    s.lives -= 1;
    s.combo = 0;
    s.graceTimer = CONFIG.hitGraceSeconds;
    s.shake = CONFIG.shakeOnHit;
    this._burst(item.x, item.y, '#ff5a4d', CONFIG.particleBurst + 8);
    this._addFloat(item.x, item.y - 14, 'OUCH!', '#ff8a7a');
    if (s.lives <= 0) {
      this._endRun();
      return { sound: 'over' };
    }
    return { sound: 'hit' };
  }

  _advanceWave() {
    const s = this.state;
    s.wave += 1;
    s.catchesThisWave = 0;
    const bonus = CONFIG.wave.bonusPerWave * (s.wave - 1);
    s.score += bonus;
    s.waveBannerTimer = CONFIG.wave.bannerSeconds;
    this._addFloat(CONFIG.width / 2, 180, `WAVE ${s.wave}  +${bonus}`, '#7de3ff');
    return { sound: 'wave' };
  }

  _endRun() {
    const s = this.state;
    s.phase = PHASE.OVER;
    s.finalScore = s.score;
    s.finalWave = s.wave;
    s.floats = []; // stray "+20"s must not bleed through the panel
    s.newBest = s.score > this.best;
    if (s.newBest) {
      this.best = s.score;
      try {
        window.localStorage.setItem('emberfall-best', String(s.score));
      } catch {
        // Private mode: the best score just lives for this session.
      }
    }
  }

  // ---- per-frame update ------------------------------------------------

  // Returns a list of sound names main.js should play this frame.
  update(dt, axis, mouseX) {
    const s = this.state;
    const sounds = [];
    if (s.phase !== PHASE.PLAYING) return sounds;
    s.elapsed += dt;

    // Keeper movement: keys move at fixed speed, mouse sets a target.
    const half = CONFIG.keeper.width / 2;
    if (mouseX !== null && mouseX !== undefined) s.keeperTargetX = mouseX;
    if (s.keeperTargetX !== null) {
      const dx = s.keeperTargetX - s.keeperX;
      const step = CONFIG.keeper.speed * dt;
      s.keeperX += Math.abs(dx) <= step ? dx : Math.sign(dx) * step;
      if (axis !== 0) s.keeperTargetX = null; // keys take over again
    } else {
      s.keeperX += axis * CONFIG.keeper.speed * dt;
    }
    s.keeperX = Math.max(half, Math.min(CONFIG.width - half, s.keeperX));

    if (s.graceTimer > 0) s.graceTimer -= dt;
    if (s.waveBannerTimer > 0) s.waveBannerTimer -= dt;
    if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);

    // Spawning.
    const spawnEvery = Math.max(
      CONFIG.ember.minSpawnEvery,
      CONFIG.ember.spawnEvery - (s.wave - 1) * CONFIG.ember.spawnFasterPerWave,
    );
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      this._spawnOne();
      s.spawnTimer = spawnEvery * this._rand(0.75, 1.25);
    }
    s.fireflyTimer -= dt;
    if (s.fireflyTimer <= 0) {
      this._spawnFirefly();
      s.fireflyTimer = CONFIG.firefly.spawnEvery * this._rand(0.8, 1.3);
    }

    // Falling things.
    const ky = CONFIG.keeper.y;
    const kHalf = CONFIG.keeper.width / 2;
    const kept = [];
    for (const item of s.items) {
      item.y += item.vy * dt;
      item.x += item.vx * dt + Math.sin(s.elapsed * item.drift + item.seed) * 12 * dt;
      if (item.x < 16) item.x = 16;
      if (item.x > CONFIG.width - 16) item.x = CONFIG.width - 16;

      const caught =
        item.y + item.r >= ky - 6 &&
        item.y <= ky + CONFIG.keeper.height &&
        Math.abs(item.x - s.keeperX) <= kHalf + item.r * 0.6;
      if (caught) {
        if (item.kind === KIND.EMBER) sounds.push(this._catchEmber(item));
        else if (item.kind === KIND.FIREFLY) sounds.push(this._catchFirefly(item));
        else if (s.graceTimer <= 0) sounds.push(this._hitCinder(item));
        // A cinder during grace passes through the keeper harmlessly.
        continue;
      }
      if (item.y - item.r > CONFIG.groundY) {
        // It hit the ground. A missed ember breaks the combo.
        if (item.kind === KIND.EMBER) {
          if (s.combo >= CONFIG.combo.step) this._addFloat(item.x, CONFIG.groundY - 18, 'combo lost', '#9fb4d8');
          s.combo = 0;
        }
        continue;
      }
      kept.push(item);
    }
    s.items = kept;

    // Particles and floating texts.
    s.particles = s.particles.filter((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 260 * dt;
      p.life -= dt / p.maxLife;
      return p.life > 0;
    });
    s.floats = s.floats.filter((f) => {
      f.y -= 34 * dt;
      f.life -= dt * 0.9;
      return f.life > 0;
    });
    return sounds;
  }
}
