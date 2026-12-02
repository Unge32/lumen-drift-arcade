// neon-reef-renderer.js — canvas rendering: parallax reef silhouettes, phase gradients,
// glow, vignette, moth with wing flutter and dash trail, shards, orbs, particles,
// popups, wave banner, flashes, and the attract / pause / game-over overlays.
// The HUD bar itself is DOM (see index.html); this file draws the world only.
import { mulberry32 } from './seeded-drift-random.js';

const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;
const REEF_SEED = 20261202;

function buildReefRidge(seed, baseHeight, variation, step) {
  const rng = mulberry32(seed);
  const points = [];
  const count = Math.ceil(VIEW_WIDTH / step) + 3;
  for (let i = 0; i < count; i++) {
    const h = baseHeight + (rng() - 0.5) * variation;
    points.push({ x: i * step, top: VIEW_HEIGHT - h, spike: rng() < 0.35 ? 26 + rng() * 60 : 0 });
  }
  return { points, step };
}

export class NeonReefRenderer {
  constructor() {
    this.phase = null;
    this.farRidge = buildReefRidge(REEF_SEED + 11, 150, 90, 64);
    this.midRidge = buildReefRidge(REEF_SEED + 23, 105, 110, 52);
    this.nearRidge = buildReefRidge(REEF_SEED + 37, 62, 70, 44);
    this.embers = [];
    this.emberTimer = 0;
  }

  setPhase(phase) {
    this.phase = phase;
  }

  drawRidge(ctx, ridge, offset, color, time) {
    const width = VIEW_WIDTH;
    const drift = ((offset % (ridge.step * ridge.points.length)) + ridge.step * ridge.points.length)
      % (ridge.step * ridge.points.length);
    ctx.fillStyle = color;
    for (let pass = 0; pass < 2; pass++) {
      const baseX = pass * ridge.step * ridge.points.length - drift;
      ctx.beginPath();
      ctx.moveTo(baseX - ridge.step, VIEW_HEIGHT + 4);
      for (const point of ridge.points) {
        const x = baseX + point.x;
        const sway = Math.sin(time * 0.4 + point.x * 0.01) * 3;
        ctx.lineTo(x, point.top + sway);
        if (point.spike > 0) {
          ctx.lineTo(x + ridge.step * 0.28, point.top - point.spike + sway);
          ctx.lineTo(x + ridge.step * 0.52, point.top + sway);
        }
      }
      ctx.lineTo(baseX + ridge.step * ridge.points.length, VIEW_HEIGHT + 4);
      ctx.closePath();
      ctx.fill();
    }
    void width;
  }

  drawBackground(ctx, time) {
    const phase = this.phase;
    const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
    gradient.addColorStop(0, phase.bgTop);
    gradient.addColorStop(1, phase.bgBottom);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    // Distant glow bloom at the reef's heart.
    const bloom = ctx.createRadialGradient(640, 430, 20, 640, 430, 520);
    bloom.addColorStop(0, phase.shard + '22');
    bloom.addColorStop(1, phase.shard + '00');
    ctx.fillStyle = bloom;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

    this.drawRidge(ctx, this.farRidge, time * 6, phase.reefFar, time);
    this.drawRidge(ctx, this.midRidge, time * 14, phase.reefMid, time);
    this.drawRidge(ctx, this.nearRidge, time * 26, phase.reefNear, time);
  }

  updateEmbers(dt, phase) {
    if (!phase.ember) {
      this.embers = [];
      return;
    }
    this.emberTimer -= dt;
    if (this.emberTimer <= 0 && this.embers.length < 46) {
      this.embers.push({
        x: Math.random() * VIEW_WIDTH,
        y: VIEW_HEIGHT + 8,
        vy: 22 + Math.random() * 42,
        vx: (Math.random() - 0.5) * 10,
        size: 1.5 + Math.random() * 2.5,
        age: 0,
        life: 7 + Math.random() * 4,
      });
      this.emberTimer = 0.12;
    }
    for (const ember of this.embers) {
      ember.age += dt;
      ember.y -= ember.vy * dt;
      ember.x += ember.vx * dt + Math.sin(ember.age * 2 + ember.x * 0.02) * 8 * dt;
    }
    this.embers = this.embers.filter((ember) => ember.age < ember.life && ember.y > -12);
  }

  drawEmbers(ctx, phase) {
    ctx.fillStyle = phase.shard;
    for (const ember of this.embers) {
      const alpha = 0.4 + 0.6 * Math.abs(Math.sin(ember.age * 3));
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(ember.x, ember.y, ember.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawShard(ctx, shard, phase, time) {
    const blink = shard.age > 4.5;
    const alpha = blink ? (Math.sin(time * 18) > 0 ? 1 : 0.25) : 1;
    const pulse = 1 + Math.sin(shard.pulse) * 0.14;
    const size = 13 * pulse;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(shard.x, shard.y);
    ctx.rotate(Math.PI / 4 + Math.sin(shard.pulse * 0.5) * 0.2);
    ctx.shadowColor = phase.shard;
    ctx.shadowBlur = 14;
    ctx.fillStyle = phase.shard;
    ctx.fillRect(-size / 2, -size / 2, size, size);
    ctx.shadowBlur = 0;
    ctx.fillStyle = phase.shardCore;
    const core = size * 0.45;
    ctx.fillRect(-core / 2, -core / 2, core, core);
    ctx.restore();
  }

  drawOrb(ctx, orb, phase, time) {
    ctx.save();
    ctx.translate(orb.x, orb.y);
    ctx.shadowColor = phase.orbRim;
    ctx.shadowBlur = 16;
    ctx.fillStyle = phase.orbBody;
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = phase.orbRim;
    ctx.stroke();
    // Rotating inner swirl.
    ctx.save();
    ctx.rotate(orb.spin);
    ctx.strokeStyle = phase.orbRim;
    ctx.globalAlpha = 0.85;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, orb.radius * 0.55, 0, Math.PI * 1.25);
    ctx.stroke();
    ctx.restore();
    if (orb.elite) {
      const pulse = 1 + Math.sin(time * 6 + orb.wobblePhase) * 0.12;
      ctx.fillStyle = '#FF2E9A';
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.arc(0, 0, orb.radius * 0.3 * pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = '#FF2E9A';
      ctx.globalAlpha = 0.5;
      ctx.beginPath();
      ctx.arc(0, 0, orb.radius * 1.25 * pulse, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  drawMoth(ctx, moth, time) {
    if (!moth.alive) return;
    const blinkOff = moth.invulnerable && Math.floor(time * 14) % 2 === 0;
    // Dash trail.
    for (let i = moth.trail.length - 1; i >= 0; i--) {
      const point = moth.trail[i];
      if (point.life <= 0) continue;
      ctx.globalAlpha = point.life * 0.8;
      ctx.fillStyle = '#FFD166';
      ctx.beginPath();
      ctx.arc(point.x, point.y, 13 * point.life + 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (blinkOff) return;

    // Glow halo.
    const halo = ctx.createRadialGradient(moth.x, moth.y, 6, moth.x, moth.y, 82);
    halo.addColorStop(0, 'rgba(255, 209, 102, 0.6)');
    halo.addColorStop(1, 'rgba(255, 209, 102, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(moth.x, moth.y, 82, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(moth.x, moth.y);
    ctx.rotate(moth.angle);
    const flap = Math.sin(moth.wingPhase) * 0.75;
    // Wings.
    ctx.fillStyle = 'rgba(255, 240, 196, 0.95)';
    ctx.save();
    ctx.rotate(-0.5 - flap * 0.45);
    ctx.beginPath();
    ctx.ellipse(-2, -14, 17, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.rotate(0.5 + flap * 0.45);
    ctx.beginPath();
    ctx.ellipse(-2, 14, 17, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Body: warm lantern gold with a white-hot core.
    ctx.fillStyle = '#FFD166';
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFF6DB';
    ctx.beginPath();
    ctx.arc(5, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, particles) {
    for (const p of particles) {
      const alpha = 1 - p.age / p.life;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawPopups(ctx, popups) {
    ctx.textAlign = 'center';
    for (const pop of popups) {
      const alpha = 1 - pop.age / pop.life;
      ctx.globalAlpha = alpha;
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
      ctx.strokeText(pop.text, pop.x, pop.y);
      ctx.fillStyle = pop.color;
      ctx.fillText(pop.text, pop.x, pop.y);
    }
    ctx.globalAlpha = 1;
  }

  drawBanner(ctx, particles) {
    if (particles.bannerTimer <= 0) return;
    const progress = particles.bannerProgress();
    const scale = 0.7 + 0.3 * progress;
    ctx.save();
    ctx.translate(640, 300);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, progress * 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 62px system-ui, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.strokeText(particles.bannerText, 0, 0);
    ctx.fillStyle = '#FFD166';
    ctx.fillText(particles.bannerText, 0, 0);
    if (particles.bannerSub) {
      ctx.font = 'bold 30px system-ui, sans-serif';
      ctx.lineWidth = 5;
      ctx.strokeText(particles.bannerSub, 0, 46);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(particles.bannerSub, 0, 46);
    }
    ctx.restore();
  }

  drawVignette(ctx) {
    const gradient = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
    gradient.addColorStop(0, 'rgba(0, 0, 0, 0)');
    gradient.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  }

  drawAttractOverlay(ctx, time) {
    ctx.fillStyle = 'rgba(2, 10, 16, 0.45)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    const bob = Math.sin(time * 2) * 4;
    ctx.font = 'bold 84px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.strokeText('LUMEN DRIFT', 640, 300 + bob);
    const titleGradient = ctx.createLinearGradient(440, 0, 840, 0);
    titleGradient.addColorStop(0, '#37F2E2');
    titleGradient.addColorStop(0.5, '#FFD166');
    titleGradient.addColorStop(1, '#FF6EC7');
    ctx.fillStyle = titleGradient;
    ctx.fillText('LUMEN DRIFT', 640, 300 + bob);
    ctx.font = '28px system-ui, sans-serif';
    ctx.fillStyle = '#EAF6F6';
    ctx.fillText('Penjaga Cahaya Terakhir', 640, 348 + bob);
    const pulse = 0.65 + 0.35 * Math.sin(time * 3.2);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 30px system-ui, sans-serif';
    ctx.fillStyle = '#FFD166';
    ctx.fillText('tekan SPASI untuk mulai', 640, 430);
    ctx.globalAlpha = 1;
    ctx.font = '19px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(234, 246, 246, 0.8)';
    ctx.fillText('WASD / panah bergerak   ·   klik / SPASI dash   ·   P jeda   ·   M suara', 640, 486);
  }

  drawPauseOverlay(ctx) {
    ctx.fillStyle = 'rgba(2, 10, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.lineWidth = 8;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.8)';
    ctx.strokeText('JEDA', 640, 350);
    ctx.fillStyle = '#FFD166';
    ctx.fillText('JEDA', 640, 350);
    ctx.font = '26px system-ui, sans-serif';
    ctx.fillStyle = '#EAF6F6';
    ctx.fillText('tekan P untuk lanjut', 640, 404);
  }

  drawGameOverOverlay(ctx, ledger, wave) {
    ctx.fillStyle = 'rgba(4, 2, 10, 0.72)';
    ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
    ctx.textAlign = 'center';
    ctx.font = 'bold 76px system-ui, sans-serif';
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
    ctx.strokeText('CAHAYA PADAM', 640, 250);
    ctx.fillStyle = '#FF4D6D';
    ctx.fillText('CAHAYA PADAM', 640, 250);
    ctx.font = 'bold 92px system-ui, sans-serif';
    ctx.fillStyle = '#FFD166';
    ctx.fillText(String(ledger.score), 640, 372);
    ctx.font = '22px system-ui, sans-serif';
    ctx.fillStyle = '#EAF6F6';
    ctx.fillText('SKOR AKHIR', 640, 404);
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    ctx.fillText(
      `Wave ${wave}   ·   ${ledger.shardsCollected} cahaya   ·   kombo terbaik ×${ledger.bestCombo}   ·   ${ledger.grazes} graze`,
      640,
      468,
    );
    const pulse = 0.65 + 0.35 * Math.sin(Date.now() / 300);
    ctx.globalAlpha = pulse;
    ctx.font = 'bold 28px system-ui, sans-serif';
    ctx.fillStyle = '#FFD166';
    ctx.fillText('Tekan R / klik untuk main lagi', 640, 540);
    ctx.globalAlpha = 1;
  }

  draw(ctx, world) {
    const { phase, time } = world;
    ctx.save();
    const shake = world.particles.shakeOffset();
    ctx.translate(shake.x, shake.y);
    this.drawBackground(ctx, time);
    this.updateEmbers(1 / 60, phase);
    this.drawEmbers(ctx, phase);
    for (const shard of world.shards.shards) this.drawShard(ctx, shard, phase, time);
    for (const orb of world.orbs.orbs) this.drawOrb(ctx, orb, phase, time);
    this.drawMoth(ctx, world.moth, time);
    this.drawParticles(ctx, world.particles.particles);
    this.drawPopups(ctx, world.particles.popups);
    this.drawBanner(ctx, world.particles);
    this.drawVignette(ctx);
    const flashAlpha = world.particles.flashAlpha();
    if (flashAlpha > 0) {
      ctx.fillStyle = `rgba(${world.particles.flashColor}, ${Math.min(1, flashAlpha)})`;
      ctx.fillRect(-20, -20, VIEW_WIDTH + 40, VIEW_HEIGHT + 40);
    }
    if (world.hitFlashTimer > 0) {
      const red = ctx.createRadialGradient(640, 360, 240, 640, 360, 720);
      red.addColorStop(0, 'rgba(255, 30, 60, 0)');
      red.addColorStop(1, `rgba(255, 30, 60, ${0.55 * (world.hitFlashTimer / 0.35)})`);
      ctx.fillStyle = red;
      ctx.fillRect(-20, -20, VIEW_WIDTH + 40, VIEW_HEIGHT + 40);
    }
    if (world.mode === 'attract') this.drawAttractOverlay(ctx, time);
    if (world.mode === 'paused') this.drawPauseOverlay(ctx);
    if (world.mode === 'gameover') this.drawGameOverOverlay(ctx, world.ledger, world.wave);
    ctx.restore();
  }
}
