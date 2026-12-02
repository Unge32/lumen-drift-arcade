// score-ledger.js — score, combo, wave bonus, graze bonus, and run statistics
// (shards collected, best combo, wave reached) shown on the game-over screen.
export const COMBO_MAX = 8;
export const COMBO_WINDOW_SECONDS = 2.5;
export const SHARD_BASE_POINTS = 10;
export const GRAZE_POINTS = 25;

export class ScoreLedger {
  constructor() {
    this.reset();
  }

  reset() {
    this.score = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.bestCombo = 0;
    this.shardsCollected = 0;
    this.grazes = 0;
    this.waveReached = 1;
  }

  collectShard() {
    this.combo = Math.min(COMBO_MAX, this.combo + 1);
    this.comboTimer = COMBO_WINDOW_SECONDS;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    const points = SHARD_BASE_POINTS * this.combo;
    this.score += points;
    this.shardsCollected += 1;
    return points;
  }

  collectGraze() {
    this.score += GRAZE_POINTS;
    this.grazes += 1;
    return GRAZE_POINTS;
  }

  awardWaveBonus(wave, bonus) {
    this.score += bonus;
    if (wave > this.waveReached) this.waveReached = wave;
    return bonus;
  }

  update(dt) {
    if (this.combo > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) {
        this.combo = 0;
        this.comboTimer = 0;
      }
    }
  }

  comboFraction() {
    if (this.combo === 0) return 0;
    return Math.max(0, this.comboTimer / COMBO_WINDOW_SECONDS);
  }
}
