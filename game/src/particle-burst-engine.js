// particle-burst-engine.js — particles, screen shake, hitstop, floating score popups,
// and the centre-screen wave banner. Pure visual juice; no gameplay state lives here.
export class ParticleBurstEngine {
  constructor() {
    this.particles = [];
    this.popups = [];
    this.bannerText = '';
    this.bannerSub = '';
    this.bannerTimer = 0;
    this.shakeTime = 0;
    this.shakeMagnitude = 0;
    this.hitstopTimer = 0;
    this.flashTimer = 0;
    this.flashColor = '255,255,255';
    this.flashPeak = 0;
  }

  reset() {
    this.particles = [];
    this.popups = [];
    this.bannerText = '';
    this.bannerTimer = 0;
    this.shakeTime = 0;
    this.hitstopTimer = 0;
    this.flashTimer = 0;
  }

  burst(x, y, color, count, speed = 160) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const v = speed * (0.35 + Math.random() * 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        life: 0.5 + Math.random() * 0.4,
        age: 0,
        size: 2 + Math.random() * 3.5,
        color,
      });
    }
  }

  emberDrift(x, y, color) {
    this.particles.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 14,
      vy: -18 - Math.random() * 26,
      life: 1.6 + Math.random() * 1.2,
      age: 0,
      size: 1.5 + Math.random() * 2.5,
      color,
    });
  }

  popup(x, y, text, color) {
    this.popups.push({ x, y, text, color, age: 0, life: 0.8 });
  }

  showBanner(text, sub = '') {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerTimer = 1.6;
  }

  shake(magnitude, seconds) {
    this.shakeMagnitude = Math.max(this.shakeMagnitude, magnitude);
    this.shakeTime = Math.max(this.shakeTime, seconds);
  }

  hitstop(seconds) {
    this.hitstopTimer = Math.max(this.hitstopTimer, seconds);
  }

  flash(color, peak, seconds) {
    this.flashColor = color;
    this.flashPeak = peak;
    this.flashTimer = seconds;
  }

  get inHitstop() {
    return this.hitstopTimer > 0;
  }

  shakeOffset() {
    if (this.shakeTime <= 0) return { x: 0, y: 0 };
    const m = this.shakeMagnitude * (this.shakeTime / 0.15);
    return { x: (Math.random() - 0.5) * 2 * m, y: (Math.random() - 0.5) * 2 * m };
  }

  update(dt) {
    if (this.hitstopTimer > 0) this.hitstopTimer -= dt;
    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      if (this.shakeTime <= 0) this.shakeMagnitude = 0;
    }
    if (this.flashTimer > 0) this.flashTimer -= dt;
    if (this.bannerTimer > 0) this.bannerTimer -= dt;
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 1 - 2.2 * dt;
      p.vy *= 1 - 2.2 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const pop of this.popups) {
      pop.age += dt;
      pop.y -= 42 * dt;
    }
    this.popups = this.popups.filter((pop) => pop.age < pop.life);
  }

  flashAlpha() {
    if (this.flashTimer <= 0) return 0;
    return this.flashPeak * (this.flashTimer / 0.15);
  }

  bannerProgress() {
    if (this.bannerTimer <= 0) return 0;
    const t = 1.6 - this.bannerTimer;
    if (t < 0.18) return t / 0.18;
    if (this.bannerTimer < 0.4) return this.bannerTimer / 0.4;
    return 1;
  }
}
