// lantern-moth.js — Kunang, the lantern-moth player: keyboard + mouse-drift movement,
// dash with invulnerability and a fading gold trail, lives, wing flutter, glow.
export const MOTH_MOVE_SPEED = 340;
export const MOTH_DASH_SPEED = 620;
export const MOTH_DASH_TIME = 0.18;
export const MOTH_DASH_COOLDOWN = 1.2;
export const MOTH_DASH_INVULN = 0.35;
export const MOTH_HIT_INVULN = 1.0;
export const MOTH_RADIUS = 14;
export const MOTH_GLOW_RADIUS = 60;

export class LanternMoth {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.angle = 0;
    this.lives = 3;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.wingPhase = 0;
    this.trail = [];
    this.alive = true;
  }

  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.lives = 3;
    this.dashTimer = 0;
    this.dashCooldown = 0;
    this.invulnTimer = 0;
    this.trail = [];
    this.alive = true;
  }

  startDash() {
    if (this.dashCooldown > 0 || this.dashTimer > 0) return false;
    this.dashTimer = MOTH_DASH_TIME;
    this.dashCooldown = MOTH_DASH_COOLDOWN;
    this.invulnTimer = Math.max(this.invulnTimer, MOTH_DASH_INVULN);
    return true;
  }

  get dashing() {
    return this.dashTimer > 0;
  }

  get invulnerable() {
    return this.invulnTimer > 0;
  }

  get dashReadyFraction() {
    return this.dashCooldown <= 0 ? 1 : 1 - this.dashCooldown / MOTH_DASH_COOLDOWN;
  }

  update(dt, input, bounds) {
    this.wingPhase += dt * 26;
    if (this.dashCooldown > 0) this.dashCooldown -= dt;
    if (this.dashTimer > 0) this.dashTimer -= dt;
    if (this.invulnTimer > 0) this.invulnTimer -= dt;

    let mx = 0;
    let my = 0;
    if (input.left) mx -= 1;
    if (input.right) mx += 1;
    if (input.up) my -= 1;
    if (input.down) my += 1;
    const keysHeld = mx !== 0 || my !== 0;

    if (this.dashing) {
      const speed = MOTH_DASH_SPEED;
      this.x += Math.cos(this.angle) * speed * dt;
      this.y += Math.sin(this.angle) * speed * dt;
    } else if (keysHeld) {
      const len = Math.hypot(mx, my) || 1;
      this.vx = (mx / len) * MOTH_MOVE_SPEED;
      this.vy = (my / len) * MOTH_MOVE_SPEED;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.angle = Math.atan2(this.vy, this.vx);
    } else if (input.mouseActive) {
      const dx = input.mouseX - this.x;
      const dy = input.mouseY - this.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 4) {
        this.x += dx * 0.12;
        this.y += dy * 0.12;
        this.angle = Math.atan2(dy, dx);
      }
    }

    const margin = 26;
    this.x = Math.max(margin, Math.min(bounds.width - margin, this.x));
    this.y = Math.max(64, Math.min(bounds.height - margin, this.y));

    this.trail.unshift({ x: this.x, y: this.y, life: 1 });
    if (this.trail.length > 22) this.trail.pop();
    for (const point of this.trail) point.life -= dt * 2.6;
    while (this.trail.length && this.trail[this.trail.length - 1].life <= 0) this.trail.pop();
  }
}
