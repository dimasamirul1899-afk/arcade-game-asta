// Render: everything drawn on the canvas. Pure drawing — it never
// changes the world, it only reads world.state.
import { CONFIG, PHASE } from './config.js';
import { KIND } from './world.js';

const SKY_TOP = '#0b1030';
const SKY_BOTTOM = '#1b2a52';
const GROUND = '#101d33';
const EMBER_CORE = '#ffd76a';
const EMBER_GLOW = '#ff8c1a';
const CINDER_BODY = '#2a2f3a';
const CINDER_RIM = '#ff5a4d';
const FIREFLY_BODY = '#ffe14d';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.stars = [];
    for (let i = 0; i < 90; i++) {
      this.stars.push({
        x: Math.random() * CONFIG.width,
        y: Math.random() * 420,
        r: Math.random() * 1.6 + 0.4,
        tw: Math.random() * Math.PI * 2,
      });
    }
    this.hills = [];
    for (let x = 0; x <= CONFIG.width; x += 60) {
      this.hills.push({ x, h: 26 + Math.sin(x * 0.013) * 14 + Math.cos(x * 0.031) * 8 });
    }
  }

  draw(state, best, time, shotMode = false) {
    const ctx = this.ctx;
    ctx.save();
    if (state.shake > 0) {
      ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
    }
    this._drawSky(ctx, time);
    this._drawGround(ctx);
    if (state.phase === PHASE.TITLE) {
      this._drawTitle(ctx, best, time, shotMode);
    } else {
      this._drawItems(ctx, state, time);
      this._drawKeeper(ctx, state, time);
      this._drawParticles(ctx, state);
      this._drawFloats(ctx, state);
      this._drawHud(ctx, state, best);
      if (state.waveBannerTimer > 0 && state.phase === PHASE.PLAYING) this._drawWaveBanner(ctx, state);
      if (state.phase === PHASE.PAUSED) this._drawPaused(ctx);
      if (state.phase === PHASE.OVER) this._drawGameOver(ctx, state, best);
    }
    ctx.restore();
  }

  // ---- backdrop ---------------------------------------------------------

  _drawSky(ctx, time) {
    const g = ctx.createLinearGradient(0, 0, 0, CONFIG.height);
    g.addColorStop(0, SKY_TOP);
    g.addColorStop(0.75, SKY_BOTTOM);
    g.addColorStop(1, '#0e1830');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
    // Twinkling stars.
    for (const st of this.stars) {
      const a = 0.35 + 0.4 * Math.abs(Math.sin(time * 0.9 + st.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#cfe4ff';
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // A big low moon, the garden's lamp.
    const moon = ctx.createRadialGradient(830, 92, 8, 830, 92, 90);
    moon.addColorStop(0, 'rgba(255,244,200,0.95)');
    moon.addColorStop(0.35, 'rgba(255,238,180,0.55)');
    moon.addColorStop(1, 'rgba(255,238,180,0)');
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(830, 92, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath();
    ctx.arc(830, 92, 34, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawGround(ctx) {
    ctx.fillStyle = GROUND;
    ctx.beginPath();
    ctx.moveTo(0, CONFIG.groundY);
    for (const h of this.hills) ctx.lineTo(h.x, CONFIG.groundY - h.h * 0.4);
    ctx.lineTo(CONFIG.width, CONFIG.groundY);
    ctx.lineTo(CONFIG.width, CONFIG.height);
    ctx.lineTo(0, CONFIG.height);
    ctx.closePath();
    ctx.fill();
    // Faint grass tufts along the ground line.
    ctx.strokeStyle = 'rgba(90,160,110,0.5)';
    ctx.lineWidth = 2;
    for (let x = 24; x < CONFIG.width; x += 46) {
      const lean = Math.sin(x * 0.7) * 4;
      ctx.beginPath();
      ctx.moveTo(x, CONFIG.groundY + 2);
      ctx.lineTo(x + lean, CONFIG.groundY - 12);
      ctx.stroke();
    }
  }

  // ---- entities -----------------------------------------------------------

  _drawItems(ctx, state, time) {
    for (const item of state.items) {
      if (item.kind === KIND.EMBER) this._drawEmber(ctx, item, time);
      else if (item.kind === KIND.CINDER) this._drawCinder(ctx, item, time);
      else this._drawFirefly(ctx, item, time);
    }
  }

  _drawEmber(ctx, item, time) {
    const flicker = 0.75 + 0.25 * Math.sin(time * 9 + item.seed);
    const glow = ctx.createRadialGradient(item.x, item.y, 1, item.x, item.y, item.r * 3.2);
    glow.addColorStop(0, `rgba(255,180,60,${0.85 * flicker})`);
    glow.addColorStop(1, 'rgba(255,140,26,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(item.x, item.y, item.r * 3.2, 0, Math.PI * 2);
    ctx.fill();
    // Teardrop flame.
    ctx.fillStyle = EMBER_GLOW;
    ctx.beginPath();
    ctx.moveTo(item.x, item.y - item.r - 3 - Math.sin(time * 6 + item.seed) * 2);
    ctx.quadraticCurveTo(item.x + item.r, item.y + 2, item.x, item.y + item.r * 0.8);
    ctx.quadraticCurveTo(item.x - item.r, item.y + 2, item.x, item.y - item.r - 3 - Math.sin(time * 6 + item.seed) * 2);
    ctx.fill();
    ctx.fillStyle = EMBER_CORE;
    ctx.beginPath();
    ctx.arc(item.x, item.y + 1, item.r * 0.45, 0, Math.PI * 2);
    ctx.fill();
  }

  _drawCinder(ctx, item, time) {
    const spin = time * 1.4 + item.seed;
    ctx.save();
    ctx.translate(item.x, item.y);
    ctx.rotate(spin);
    ctx.fillStyle = CINDER_BODY;
    ctx.strokeStyle = CINDER_RIM;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const px = Math.cos(a) * item.r;
      const py = Math.sin(a) * item.r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = CINDER_RIM;
    ctx.beginPath();
    ctx.arc(0, 0, item.r * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawFirefly(ctx, item, time) {
    const wing = Math.sin(time * 22 + item.seed) * 0.6;
    ctx.save();
    ctx.translate(item.x, item.y);
    const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, item.r * 3);
    glow.addColorStop(0, 'rgba(255,225,77,0.8)');
    glow.addColorStop(1, 'rgba(255,225,77,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, item.r * 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.ellipse(-item.r * 0.7, -2, item.r * 0.7, item.r * 0.35, -0.5 - wing * 0.3, 0, Math.PI * 2);
    ctx.ellipse(item.r * 0.7, -2, item.r * 0.7, item.r * 0.35, 0.5 + wing * 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = FIREFLY_BODY;
    ctx.beginPath();
    ctx.ellipse(0, 0, item.r * 0.55, item.r * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  _drawKeeper(ctx, state, time) {
    const x = state.keeperX;
    const y = CONFIG.keeper.y;
    const w = CONFIG.keeper.width;
    const blink = state.graceTimer > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    if (blink) ctx.globalAlpha = 0.35;
    // The lantern basket the keeper carries: a wide glowing tray.
    const glow = ctx.createRadialGradient(x, y + 4, 4, x, y + 4, w * 0.75);
    glow.addColorStop(0, 'rgba(255,190,80,0.5)');
    glow.addColorStop(1, 'rgba(255,190,80,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y + 4, w * 0.75, 0, Math.PI * 2);
    ctx.fill();
    // Body: a little hooded keeper in a teal cloak.
    ctx.fillStyle = '#2f8f7a';
    ctx.beginPath();
    ctx.moveTo(x - w * 0.32, y + 18);
    ctx.quadraticCurveTo(x - w * 0.36, y - 6, x, y - 14);
    ctx.quadraticCurveTo(x + w * 0.36, y - 6, x + w * 0.32, y + 18);
    ctx.closePath();
    ctx.fill();
    // Hood + face.
    ctx.fillStyle = '#37a58c';
    ctx.beginPath();
    ctx.arc(x, y - 12, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9b0';
    ctx.beginPath();
    ctx.arc(x, y - 11, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1b2a52';
    ctx.beginPath();
    ctx.arc(x - 3, y - 12, 1.6, 0, Math.PI * 2);
    ctx.arc(x + 3, y - 12, 1.6, 0, Math.PI * 2);
    ctx.fill();
    // The tray rim.
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(x - w / 2, y + 8, w, 5);
    ctx.fillStyle = '#c98a3f';
    ctx.fillRect(x - w / 2, y + 8, w, 2);
    ctx.restore();
  }

  _drawParticles(ctx, state) {
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  _drawFloats(ctx, state) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    for (const f of state.floats) {
      ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  // ---- HUD ------------------------------------------------------------------

  _drawHud(ctx, state, best) {
    ctx.textBaseline = 'alphabetic';
    // Lives, top-left: little lanterns, one per life.
    for (let i = 0; i < CONFIG.keeper.startLives; i++) {
      const lx = 30 + i * 34;
      const ly = 30;
      ctx.globalAlpha = i < state.lives ? 1 : 0.22;
      ctx.fillStyle = '#ffb347';
      ctx.beginPath();
      ctx.arc(lx, ly, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#8a5a2b';
      ctx.fillRect(lx - 8, ly + 7, 16, 3);
      ctx.fillStyle = '#ffe9b0';
      ctx.beginPath();
      ctx.arc(lx, ly, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Score, big, top-center.
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#fff3d0';
    ctx.fillText(String(state.score).padStart(6, '0'), CONFIG.width / 2, 42);
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('SCORE', CONFIG.width / 2, 60);
    // Combo under the score.
    const mult = Math.min(CONFIG.combo.maxMultiplier, 1 + Math.floor(state.combo / CONFIG.combo.step));
    if (state.combo >= CONFIG.combo.step) {
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(`COMBO x${mult}  (${state.combo})`, CONFIG.width / 2, 84);
    }
    // Wave, top-right.
    ctx.textAlign = 'right';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#7de3ff';
    ctx.fillText(`WAVE ${state.wave}`, CONFIG.width - 24, 40);
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText(`BEST ${best}`, CONFIG.width - 24, 60);
  }

  _drawWaveBanner(ctx, state) {
    const a = Math.min(1, state.waveBannerTimer);
    ctx.globalAlpha = a;
    ctx.textAlign = 'center';
    ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#7de3ff';
    ctx.fillText(`WAVE ${state.wave}`, CONFIG.width / 2, 150);
    ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#cfe4ff';
    ctx.fillText('Catch the embers — dodge the cinders!', CONFIG.width / 2, 178);
    ctx.globalAlpha = 1;
  }

  // ---- screens ------------------------------------------------------------

  _panel(ctx, x, y, w, h) {
    ctx.fillStyle = 'rgba(8,12,28,0.72)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(125,227,255,0.45)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);
  }

  _drawTitle(ctx, best, time, shotMode = false) {
    ctx.textAlign = 'center';
    // Title with a gentle bob.
    const bob = Math.sin(time * 1.6) * 5;
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffb347';
    ctx.fillText('EMBERFALL', CONFIG.width / 2, 168 + bob);
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#7de3ff';
    ctx.fillText('— Penjaga Lentera —', CONFIG.width / 2, 204 + bob);
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText('Catch the falling embers in your lantern. Dodge the burning cinders.', CONFIG.width / 2, 258);
    ctx.fillText('Golden fireflies are worth 50 — chase them if you dare.', CONFIG.width / 2, 284);
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText('Move:  ← →  or  A / D  or mouse     •     P pause     •     M mute', CONFIG.width / 2, 330);
    ctx.fillText('3 lanterns. Every 18 catches the night gets faster.', CONFIG.width / 2, 356);
    // In shot mode the prompt never blinks off, so the photo always shows it.
    if (shotMode || Math.floor(time * 1.4) % 2 === 0) {
      ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffe9b0';
      ctx.fillText('Press SPACE or click to play', CONFIG.width / 2, 420);
    }
    if (best > 0) {
      ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(`BEST SCORE  ${best}`, CONFIG.width / 2, 462);
    }
  }

  _drawPaused(ctx) {
    this._panel(ctx, CONFIG.width / 2 - 190, 200, 380, 130);
    ctx.textAlign = 'center';
    ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ffe9b0';
    ctx.fillText('PAUSED', CONFIG.width / 2, 252);
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText('Press P to keep playing', CONFIG.width / 2, 292);
  }

  _drawGameOver(ctx, state, best) {
    this._panel(ctx, CONFIG.width / 2 - 260, 150, 520, 260);
    ctx.textAlign = 'center';
    ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ff8a7a';
    ctx.fillText('GAME OVER', CONFIG.width / 2, 208);
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#dfe9ff';
    ctx.fillText('The last lantern has gone out.', CONFIG.width / 2, 240);
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#fff3d0';
    ctx.fillText(`FINAL SCORE  ${state.finalScore}`, CONFIG.width / 2, 292);
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#7de3ff';
    ctx.fillText(`Reached wave ${state.finalWave}  •  Best combo ${state.bestCombo}`, CONFIG.width / 2, 322);
    if (state.newBest) {
      ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText('★ NEW BEST SCORE! ★', CONFIG.width / 2, 350);
    }
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#9fb4d8';
    ctx.fillText(`Best ever: ${best}     •     Press R or click to play again`, CONFIG.width / 2, 382);
  }
}
