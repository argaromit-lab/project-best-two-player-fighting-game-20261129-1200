export class CombatAudio {
  constructor() { this.ctx = null; this.muted = false; }
  start() { if (!this.ctx) { this.ctx = new AudioContext(); } if (this.ctx.state === 'suspended') this.ctx.resume(); }
  toggle() { this.muted = !this.muted; return this.muted; }
  tone(frequency, duration, type = 'triangle', volume = .06, slide = 0) {
    if (this.muted || !this.ctx) return;
    const now = this.ctx.currentTime; const osc = this.ctx.createOscillator(); const gain = this.ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(frequency, now); osc.frequency.exponentialRampToValueAtTime(Math.max(30, frequency + slide), now + duration);
    gain.gain.setValueAtTime(volume, now); gain.gain.exponentialRampToValueAtTime(.001, now + duration); osc.connect(gain).connect(this.ctx.destination); osc.start(now); osc.stop(now + duration + .02);
  }
  menu() { this.tone(220, .08, 'sine', .04, 80); this.tone(440, .12, 'sine', .035, -90); }
  hit(heavy = false) { this.tone(heavy ? 88 : 155, heavy ? .18 : .08, 'sawtooth', heavy ? .11 : .06, heavy ? -40 : -65); }
  block() { this.tone(320, .07, 'square', .035, 140); }
  parry() { this.tone(760, .14, 'sine', .08, 520); }
  round() { this.tone(260, .13, 'triangle', .05, 130); this.tone(520, .2, 'sine', .04, -60); }
}
