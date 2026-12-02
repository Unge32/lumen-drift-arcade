// wave-conductor.js — wave progression, difficulty curve, clear conditions, life bonuses,
// and the four phase palettes that re-skin the whole reef every two waves.
export const SHARDS_TO_CLEAR_WAVE = 12;
export const WAVE_TIME_LIMIT_SECONDS = 25;
export const MAX_LIVES = 5;
export const LIFE_BONUS_WAVES = [3, 6];

export const WAVE_PHASES = [
  {
    name: 'TEAL ABYSS',
    bgTop: '#04222B',
    bgBottom: '#02090E',
    reefFar: '#072E3A',
    reefMid: '#083543',
    reefNear: '#0A4152',
    shard: '#37F2E2',
    shardCore: '#D8FFFB',
    orbBody: '#1B2A4A',
    orbRim: '#FF4D6D',
    ember: false,
  },
  {
    name: 'MAGENTA STORM',
    bgTop: '#2A0A33',
    bgBottom: '#12041C',
    reefFar: '#471258',
    reefMid: '#5A1B6E',
    reefNear: '#6E2384',
    shard: '#FF6EC7',
    shardCore: '#FFE3F3',
    orbBody: '#2A0F33',
    orbRim: '#FF2E63',
    ember: false,
  },
  {
    name: 'AMBER EMBER',
    bgTop: '#40260A',
    bgBottom: '#241303',
    reefFar: '#6B4218',
    reefMid: '#85561E',
    reefNear: '#9C6826',
    shard: '#FFC53D',
    shardCore: '#FFF3D0',
    orbBody: '#331A08',
    orbRim: '#FF7A1A',
    ember: true,
  },
  {
    name: 'VOID VIOLET',
    bgTop: '#160B2E',
    bgBottom: '#070312',
    reefFar: '#2E1858',
    reefMid: '#3D1E6E',
    reefNear: '#4C2688',
    shard: '#C9B6FF',
    shardCore: '#FFFFFF',
    orbBody: '#1E0B33',
    orbRim: '#B537F2',
    ember: true,
  },
];

export function phaseForWave(wave) {
  return WAVE_PHASES[Math.min(WAVE_PHASES.length - 1, Math.floor((wave - 1) / 2))];
}

export function shardSpawnInterval(wave) {
  return Math.max(0.45, 0.9 - 0.075 * (wave - 1));
}

export function orbSpawnInterval(wave) {
  return Math.max(0.8, 2.2 - 0.2 * (wave - 1));
}

export function orbBaseSpeed(wave) {
  return 90 + 18 * wave;
}

export function eliteOrbsUnlocked(wave) {
  return wave >= 4;
}

export function waveClearBonus(wave) {
  return 100 * wave;
}

export function waveClearsWithLifeBonus(wave) {
  return LIFE_BONUS_WAVES.includes(wave);
}
