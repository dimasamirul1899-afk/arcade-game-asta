// All sound is synthesized with WebAudio oscillators — no audio files,
// no network. Each effect is one short envelope so the mix stays clean.
export class SoundBank {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this._master = null;
  }

  // Browsers require a user gesture before audio; call from the first
  // start/restart keypress or click.
  unlock() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      return;
    }
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return;
    this.ctx = new Ctor();
    this._master = this.ctx.createGain();
    this._master.gain.value = 0.16;
    this._master.connect(this.ctx.destination);
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  _tone(freq, dur, type, slideTo) {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + dur);
    gain.gain.setValueAtTime(0.9, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this._master);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  catchEmber(comboStep) {
    // Pitch climbs with the combo step: the reward is audible.
    this._tone(520 + comboStep * 60, 0.09, 'sine', 760 + comboStep * 60);
  }

  catchFirefly() {
    this._tone(880, 0.1, 'triangle', 1320);
    window.setTimeout(() => this._tone(1320, 0.12, 'triangle', 1760), 70);
  }

  hitCinder() {
    this._tone(180, 0.28, 'sawtooth', 55);
  }

  waveClear() {
    this._tone(523, 0.12, 'triangle');
    window.setTimeout(() => this._tone(659, 0.12, 'triangle'), 110);
    window.setTimeout(() => this._tone(784, 0.2, 'triangle'), 220);
  }

  gameOver() {
    this._tone(392, 0.22, 'triangle', 370);
    window.setTimeout(() => this._tone(311, 0.22, 'triangle', 294), 200);
    window.setTimeout(() => this._tone(233, 0.5, 'triangle', 196), 400);
  }
}
