// light-shard-field.js — light shards: spawn cadence by wave, 6s lifetime with a blink
// in the last 1.5s, collect detection against the moth, combo counting via the ledger.
export const SHARD_MAX_ON_FIELD = 14;
export const SHARD_LIFETIME_SECONDS = 6;
export const SHARD_BLINK_SECONDS = 1.5;
export const SHARD_RADIUS = 11;
export const SHARD_PICKUP_RADIUS = 30;

export class LightShardField {
  constructor() {
    this.shards = [];
    this.spawnTimer = 0.4;
  }

  reset() {
    this.shards = [];
    this.spawnTimer = 0.4;
  }

  spawnOne(wave, bounds, rng) {
    if (this.shards.length >= SHARD_MAX_ON_FIELD) return;
    const random = rng || Math.random;
    const x = 60 + random() * (bounds.width - 120);
    const y = 110 + random() * (bounds.height - 190);
    this.shards.push({
      x,
      y,
      age: 0,
      pulse: random() * Math.PI * 2,
      driftPhase: random() * Math.PI * 2,
    });
  }

  update(dt, wave, spawnInterval, bounds, rng) {
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnOne(wave, bounds, rng);
      this.spawnTimer = spawnInterval;
    }
    for (const shard of this.shards) {
      shard.age += dt;
      shard.pulse += dt * 5;
      shard.y += Math.sin(shard.age * 1.4 + shard.driftPhase) * 6 * dt;
    }
    this.shards = this.shards.filter((shard) => shard.age < SHARD_LIFETIME_SECONDS);
  }

  blinking(shard) {
    return shard.age > SHARD_LIFETIME_SECONDS - SHARD_BLINK_SECONDS;
  }

  collect(moth, ledger) {
    const collected = [];
    this.shards = this.shards.filter((shard) => {
      const dist = Math.hypot(shard.x - moth.x, shard.y - moth.y);
      if (dist < SHARD_PICKUP_RADIUS + SHARD_RADIUS) {
        collected.push({ x: shard.x, y: shard.y, points: ledger.collectShard() });
        return false;
      }
      return true;
    });
    return collected;
  }
}
