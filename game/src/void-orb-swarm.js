// void-orb-swarm.js — void orbs: spawn cadence and speed by wave, sine wobble drift,
// elite orbs from wave 4 (bigger, magenta core, weak homing steer), graze detection,
// and collision against the moth.
export const ORB_GRAZE_RADIUS = 28;
export const ELITE_HOMING_DEGREES_PER_SECOND = 12;
export const ELITE_RADIUS_BONUS = 8;

export class VoidOrbSwarm {
  constructor() {
    this.orbs = [];
    this.spawnTimer = 1.2;
  }

  reset() {
    this.orbs = [];
    this.spawnTimer = 1.2;
  }

  spawnOne(wave, bounds, rng, eliteAllowed) {
    const random = rng || Math.random;
    const elite = eliteAllowed && random() < 0.22;
    const side = Math.floor(random() * 4);
    let x;
    let y;
    if (side === 0) {
      x = random() * bounds.width;
      y = -30;
    } else if (side === 1) {
      x = bounds.width + 30;
      y = random() * bounds.height;
    } else if (side === 2) {
      x = random() * bounds.width;
      y = bounds.height + 30;
    } else {
      x = -30;
      y = random() * bounds.height;
    }
    const speed = (90 + 18 * wave) * (0.85 + random() * 0.3);
    const angle = Math.atan2(bounds.height / 2 - y, bounds.width / 2 - x)
      + (random() - 0.5) * 0.9;
    this.orbs.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: (16 + random() * 10) + (elite ? ELITE_RADIUS_BONUS : 0),
      wobblePhase: random() * Math.PI * 2,
      wobbleSpeed: 1.6 + random() * 1.4,
      elite,
      grazed: false,
      spin: random() * Math.PI * 2,
    });
  }

  update(dt, wave, spawnInterval, bounds, moth, rng, eliteAllowed) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnOne(wave, bounds, rng, eliteAllowed);
      this.spawnTimer = spawnInterval;
    }
    const homing = (ELITE_HOMING_DEGREES_PER_SECOND * Math.PI) / 180;
    for (const orb of this.orbs) {
      orb.wobblePhase += dt * orb.wobbleSpeed;
      orb.spin += dt * 1.2;
      const wobbleX = Math.cos(orb.wobblePhase) * 26 * dt;
      const wobbleY = Math.sin(orb.wobblePhase * 0.8) * 26 * dt;
      if (orb.elite && moth) {
        const want = Math.atan2(moth.y - orb.y, moth.x - orb.x);
        const have = Math.atan2(orb.vy, orb.vx);
        let diff = want - have;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        const steer = Math.max(-homing * dt, Math.min(homing * dt, diff));
        const speed = Math.hypot(orb.vx, orb.vy);
        const next = have + steer;
        orb.vx = Math.cos(next) * speed;
        orb.vy = Math.sin(next) * speed;
      }
      orb.x += orb.vx * dt + wobbleX;
      orb.y += orb.vy * dt + wobbleY;
    }
    this.orbs = this.orbs.filter(
      (orb) => orb.x > -80 && orb.x < bounds.width + 80 && orb.y > -80 && orb.y < bounds.height + 80,
    );
  }

  // Returns { hit: boolean, grazes: [{x, y}] } for this frame.
  checkMoth(moth) {
    let hit = false;
    const grazes = [];
    if (moth.invulnerable) {
      for (const orb of this.orbs) {
        const dist = Math.hypot(orb.x - moth.x, orb.y - moth.y);
        if (!orb.grazed && dist < orb.radius + ORB_GRAZE_RADIUS + 14 && dist > orb.radius + 14) {
          orb.grazed = true;
          grazes.push({ x: orb.x, y: orb.y });
        }
      }
      return { hit, grazes };
    }
    for (const orb of this.orbs) {
      const dist = Math.hypot(orb.x - moth.x, orb.y - moth.y);
      if (dist < orb.radius + 14) {
        hit = true;
      } else if (!orb.grazed && dist < orb.radius + ORB_GRAZE_RADIUS + 14) {
        orb.grazed = true;
        grazes.push({ x: orb.x, y: orb.y });
      }
    }
    return { hit, grazes };
  }
}
