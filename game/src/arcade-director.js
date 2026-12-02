// arcade-director.js — game states (attract / playing / paused / gameover), input routing,
// the main loop, wave-clear flow, hit / graze / collect resolution, HUD sync,
// and deterministic ?shot=N staging for the four screenshots.
import { LanternMoth, MOTH_HIT_INVULN } from './lantern-moth.js';
import { LightShardField } from './light-shard-field.js';
import { VoidOrbSwarm } from './void-orb-swarm.js';
import {
  SHARDS_TO_CLEAR_WAVE,
  WAVE_TIME_LIMIT_SECONDS,
  MAX_LIVES,
  phaseForWave,
  shardSpawnInterval,
  orbSpawnInterval,
  eliteOrbsUnlocked,
  waveClearBonus,
  waveClearsWithLifeBonus,
} from './wave-conductor.js';
import { ParticleBurstEngine } from './particle-burst-engine.js';
import { NeonReefRenderer } from './neon-reef-renderer.js';
import { ScoreLedger } from './score-ledger.js';
import { ProceduralSoundscape } from './procedural-soundscape.js';
import { makeSeededDriftRandom } from './seeded-drift-random.js';

const VIEW_WIDTH = 1280;
const VIEW_HEIGHT = 720;
const SHOT_SEED = 20261202;

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

const hudLives = document.getElementById('hud-lives');
const hudScore = document.getElementById('hud-score');
const hudCombo = document.getElementById('hud-combo');
const hudComboBar = document.getElementById('hud-combo-bar');
const hudWave = document.getElementById('hud-wave');
const hudShards = document.getElementById('hud-shards');

const world = {
  mode: 'attract',
  time: 0,
  wave: 1,
  waveTime: 0,
  waveShards: 0,
  hitFlashTimer: 0,
  phase: phaseForWave(1),
  moth: new LanternMoth(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 60),
  shards: new LightShardField(),
  orbs: new VoidOrbSwarm(),
  particles: new ParticleBurstEngine(),
  ledger: new ScoreLedger(),
  sounds: new ProceduralSoundscape(),
  renderer: new NeonReefRenderer(),
};

world.renderer.setPhase(world.phase);

const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  mouseX: VIEW_WIDTH / 2,
  mouseY: VIEW_HEIGHT / 2,
  mouseActive: false,
};

function setPhaseForWave(wave) {
  world.phase = phaseForWave(wave);
  world.renderer.setPhase(world.phase);
}

function startGame() {
  world.mode = 'playing';
  world.time = 0;
  world.wave = 1;
  world.waveTime = 0;
  world.waveShards = 0;
  world.hitFlashTimer = 0;
  setPhaseForWave(1);
  world.moth.reset(VIEW_WIDTH / 2, VIEW_HEIGHT / 2 + 60);
  world.shards.reset();
  world.orbs.reset();
  world.particles.reset();
  world.ledger.reset();
  world.sounds.unlock();
  world.particles.showBanner('WAVE 1', 'TEAL ABYSS');
}

function enterGameOver() {
  world.mode = 'gameover';
  world.moth.alive = false;
  world.ledger.waveReached = world.wave;
  world.sounds.gameOverPhrase();
}

function applyHit() {
  if (world.mode !== 'playing') return;
  world.moth.lives = Math.max(0, world.moth.lives - 1);
  world.moth.invulnTimer = MOTH_HIT_INVULN;
  world.hitFlashTimer = 0.35;
  world.particles.hitstop(0.06);
  world.particles.shake(6, 0.15);
  world.particles.burst(world.moth.x, world.moth.y, '#FF4D6D', 18, 220);
  world.sounds.hitThud();
  if (world.moth.lives <= 0) enterGameOver();
}

function clearWave() {
  const bonus = waveClearBonus(world.wave);
  world.ledger.awardWaveBonus(world.wave, bonus);
  world.sounds.waveClearArpeggio();
  world.particles.showBanner(`WAVE ${world.wave} CLEAR`, `+${bonus}`);
  world.particles.flash('255,255,255', 0.5, 0.12);
  if (waveClearsWithLifeBonus(world.wave) && world.moth.lives < MAX_LIVES) {
    world.moth.lives += 1;
    world.particles.popup(world.moth.x, world.moth.y - 40, '+1 LANTERN', '#FFD166');
  }
  world.wave += 1;
  world.waveTime = 0;
  world.waveShards = 0;
  setPhaseForWave(world.wave);
}

function updatePlaying(dt) {
  world.waveTime += dt;
  world.moth.update(dt, input, { width: VIEW_WIDTH, height: VIEW_HEIGHT });
  world.shards.update(dt, world.wave, shardSpawnInterval(world.wave), { width: VIEW_WIDTH, height: VIEW_HEIGHT });
  world.orbs.update(
    dt,
    world.wave,
    orbSpawnInterval(world.wave),
    { width: VIEW_WIDTH, height: VIEW_HEIGHT },
    world.moth,
    undefined,
    eliteOrbsUnlocked(world.wave),
  );
  world.ledger.update(dt);
  world.particles.update(dt);
  if (world.hitFlashTimer > 0) world.hitFlashTimer -= dt;

  for (const got of world.shards.collect(world.moth, world.ledger)) {
    world.waveShards += 1;
    world.particles.burst(got.x, got.y, world.phase.shard, 12);
    world.particles.popup(got.x, got.y - 18, `+${got.points}`, world.phase.shardCore);
    world.sounds.pickupBlip(world.ledger.combo);
  }

  const contact = world.orbs.checkMoth(world.moth);
  for (const graze of contact.grazes) {
    world.ledger.collectGraze();
    world.particles.popup(graze.x, graze.y - 24, 'GRAZE! +25', '#FFFFFF');
    world.particles.burst(graze.x, graze.y, '#FFFFFF', 6, 90);
    world.sounds.grazeShimmer();
  }
  if (contact.hit) applyHit();

  if (world.mode !== 'playing') return;
  if (world.waveShards >= SHARDS_TO_CLEAR_WAVE || world.waveTime >= WAVE_TIME_LIMIT_SECONDS) {
    clearWave();
  }
}

function updateAttract(dt) {
  world.moth.x = VIEW_WIDTH / 2 + Math.sin(world.time * 0.5) * 46;
  world.moth.y = VIEW_HEIGHT / 2 + 60 + Math.sin(world.time * 1.4) * 18;
  world.moth.wingPhase += dt * 26;
  world.moth.angle = Math.sin(world.time * 0.5) * 0.25;
  world.shards.update(dt, 1, 1.6, { width: VIEW_WIDTH, height: VIEW_HEIGHT });
  world.particles.update(dt);
}

let lastNow = performance.now();
let fpsFrames = 0;
let fpsWindowStart = performance.now();
window.__fps = 60;

function frame(now) {
  const dt = Math.min(0.033, Math.max(0.001, (now - lastNow) / 1000));
  lastNow = now;
  fpsFrames += 1;
  if (now - fpsWindowStart >= 1000) {
    window.__fps = Math.round((fpsFrames * 1000) / (now - fpsWindowStart));
    fpsFrames = 0;
    fpsWindowStart = now;
  }

  if (world.mode === 'playing') {
    world.time += dt;
    if (world.stagedShot) {
      // Staged screenshot: freeze gameplay, keep the scene alive visually.
      world.moth.wingPhase += dt * 26;
      world.particles.update(dt);
    } else if (world.particles.inHitstop) {
      world.particles.update(dt);
    } else {
      updatePlaying(dt);
    }
  } else if (world.mode === 'attract') {
    world.time += dt;
    updateAttract(dt);
  } else if (world.mode === 'gameover') {
    world.time += dt;
    world.particles.update(dt);
    world.orbs.update(dt, world.wave, 999, { width: VIEW_WIDTH, height: VIEW_HEIGHT }, null, undefined, false);
  }

  world.renderer.draw(ctx, world);
  syncHud();
  requestAnimationFrame(frame);
}

let lastHud = '';
function syncHud() {
  const comboText = world.ledger.combo > 1 ? `×${world.ledger.combo}` : '';
  const key = `${world.moth.lives}|${world.ledger.score}|${comboText}|${world.wave}|${world.waveShards}`;
  if (key === lastHud) return;
  lastHud = key;
  hudLives.innerHTML = '';
  for (let i = 0; i < world.moth.lives; i++) {
    const lantern = document.createElement('span');
    lantern.className = 'lantern';
    hudLives.appendChild(lantern);
  }
  hudScore.textContent = String(world.ledger.score);
  hudCombo.textContent = comboText;
  hudComboBar.style.width = `${Math.round(world.ledger.comboFraction() * 100)}%`;
  hudWave.textContent = `WAVE ${world.wave}`;
  hudShards.textContent = `◆ ${world.waveShards}/${SHARDS_TO_CLEAR_WAVE}`;
}

function doDash() {
  if (world.mode !== 'playing') return;
  if (world.moth.startDash()) world.sounds.dashWhoosh();
}

window.addEventListener('keydown', (event) => {
  if (event.code === 'ArrowLeft' || event.code === 'ArrowRight'
    || event.code === 'ArrowUp' || event.code === 'ArrowDown' || event.code === 'Space') {
    event.preventDefault();
  }
  world.sounds.unlock();
  switch (event.code) {
    case 'ArrowLeft':
    case 'KeyA':
      input.left = true;
      break;
    case 'ArrowRight':
    case 'KeyD':
      input.right = true;
      break;
    case 'ArrowUp':
    case 'KeyW':
      input.up = true;
      break;
    case 'ArrowDown':
    case 'KeyS':
      input.down = true;
      break;
    case 'Space':
      if (world.mode === 'attract') startGame();
      else if (world.mode === 'gameover') startGame();
      else doDash();
      break;
    case 'KeyP':
      if (world.mode === 'playing') world.mode = 'paused';
      else if (world.mode === 'paused') world.mode = 'playing';
      break;
    case 'KeyM':
      world.sounds.setMuted(!world.sounds.muted);
      break;
    case 'KeyR':
      if (world.mode === 'gameover' || world.mode === 'paused') startGame();
      break;
    default:
      break;
  }
});

window.addEventListener('keyup', (event) => {
  switch (event.code) {
    case 'ArrowLeft':
    case 'KeyA':
      input.left = false;
      break;
    case 'ArrowRight':
    case 'KeyD':
      input.right = false;
      break;
    case 'ArrowUp':
    case 'KeyW':
      input.up = false;
      break;
    case 'ArrowDown':
    case 'KeyS':
      input.down = false;
      break;
    default:
      break;
  }
});

canvas.addEventListener('mousemove', (event) => {
  const rect = canvas.getBoundingClientRect();
  input.mouseX = ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH;
  input.mouseY = ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT;
  input.mouseActive = true;
});

canvas.addEventListener('mousedown', (event) => {
  event.preventDefault();
  world.sounds.unlock();
  if (world.mode === 'attract') startGame();
  else if (world.mode === 'gameover') startGame();
  else if (world.mode === 'playing') doDash();
});

// ---- Deterministic screenshot staging (?shot=N, seed 20261202) ----
function placeScattered(rng, count, minX, maxX, minY, maxY, keepAway) {
  const points = [];
  let guard = 0;
  while (points.length < count && guard < 400) {
    guard += 1;
    const x = rng.range(minX, maxX);
    const y = rng.range(minY, maxY);
    if (keepAway && Math.hypot(x - keepAway.x, y - keepAway.y) < 90) continue;
    if (points.some((p) => Math.hypot(p.x - x, p.y - y) < 70)) continue;
    points.push({ x, y });
  }
  return points;
}

function stageShot(shot) {
  const rng = makeSeededDriftRandom(SHOT_SEED + shot * 7919);
  world.stagedShot = true;
  world.sounds.muted = true;
  if (shot === 4) {
    world.mode = 'gameover';
    world.wave = 6;
    world.waveTime = 12;
    setPhaseForWave(6);
    world.ledger.score = 5320;
    world.ledger.shardsCollected = 87;
    world.ledger.bestCombo = 7;
    world.ledger.grazes = 11;
    world.ledger.waveReached = 6;
    world.moth.alive = false;
    world.moth.lives = 0;
    for (const p of placeScattered(rng, 6, 120, 1160, 140, 620, null)) {
      world.shards.shards.push({ x: p.x, y: p.y, age: 1.2, pulse: rng.range(0, 6), driftPhase: rng.range(0, 6) });
    }
    for (const p of placeScattered(rng, 4, 120, 1160, 140, 620, null)) {
      world.orbs.orbs.push({
        x: p.x, y: p.y, vx: 0, vy: 0, radius: 20, wobblePhase: 0, wobbleSpeed: 0, elite: false, grazed: false, spin: 0,
      });
    }
    return;
  }

  world.mode = 'playing';
  const spec = {
    1: { wave: 3, score: 1240, lives: 3, combo: 4, waveShards: 7, shards: 8, orbs: 6, mothX: 560, mothY: 380, dash: true },
    2: { wave: 1, score: 180, lives: 3, combo: 0, waveShards: 2, shards: 10, orbs: 2, mothX: 430, mothY: 400, dash: false },
    3: { wave: 6, score: 4870, lives: 2, combo: 7, waveShards: 9, shards: 8, orbs: 9, mothX: 640, mothY: 360, dash: false },
  }[shot] || { wave: 1, score: 0, lives: 3, combo: 0, waveShards: 0, shards: 6, orbs: 3, mothX: 640, mothY: 380, dash: false };

  world.wave = spec.wave;
  world.waveTime = 8;
  setPhaseForWave(spec.wave);
  world.ledger.score = spec.score;
  world.ledger.combo = spec.combo;
  world.ledger.comboTimer = 2.0;
  world.ledger.bestCombo = spec.combo;
  world.ledger.shardsCollected = spec.waveShards + (spec.wave - 1) * 12;
  world.ledger.waveReached = spec.wave;
  world.waveShards = spec.waveShards;
  world.moth.reset(spec.mothX, spec.mothY);
  world.moth.lives = spec.lives;
  world.moth.angle = -0.4;
  if (spec.dash) {
    world.moth.dashTimer = 0.12;
    world.moth.invulnTimer = 0.3;
    for (let i = 0; i < 16; i++) {
      world.moth.trail.push({
        x: spec.mothX - Math.cos(-0.4) * i * 12,
        y: spec.mothY - Math.sin(-0.4) * i * 12,
        life: 1 - i / 16,
      });
    }
  }
  const mothPoint = { x: spec.mothX, y: spec.mothY };
  for (const p of placeScattered(rng, spec.shards, 110, 1170, 120, 620, mothPoint)) {
    world.shards.shards.push({ x: p.x, y: p.y, age: rng.range(0.2, 2.5), pulse: rng.range(0, 6), driftPhase: rng.range(0, 6) });
  }
  for (const p of placeScattered(rng, spec.orbs, 110, 1170, 120, 620, mothPoint)) {
    world.orbs.orbs.push({
      x: p.x, y: p.y, vx: 0, vy: 0,
      radius: 18 + rng.range(0, 8), wobblePhase: rng.range(0, 6), wobbleSpeed: 1.8,
      elite: spec.wave >= 4 && rng.next() < 0.3, grazed: false, spin: rng.range(0, 6),
    });
  }
  if (shot === 1) {
    // One orb right on the dash path, for tension on the cover.
    world.orbs.orbs.push({
      x: 780, y: 296, vx: 0, vy: 0,
      radius: 22, wobblePhase: 0, wobbleSpeed: 1.8,
      elite: false, grazed: false, spin: 0,
    });
  }
  // Warm up a few frames so particles and trails are alive, without advancing gameplay.
  for (let i = 0; i < 30; i++) {
    world.moth.wingPhase += (1 / 60) * 26;
    world.particles.update(1 / 60);
    world.renderer.updateEmbers(1 / 60, world.phase);
  }
  // Popups and bursts go LAST: they live only 0.8s, so staging them after the
  // warm-up keeps them visible at capture time.
  if (shot === 1) {
    world.particles.popup(700, 300, '+20', '#D8FFFB');
    world.particles.burst(700, 320, '#FF6EC7', 10, 120);
    world.particles.burst(spec.mothX + 30, spec.mothY - 10, '#FFD166', 8, 100);
  }
  if (shot === 3) {
    world.particles.popup(760, 300, 'GRAZE! +25', '#FFFFFF');
    for (let i = 0; i < 26; i++) {
      world.particles.emberDrift(rng.range(60, 1220), rng.range(300, 720), '#FFC53D');
    }
  }
}

// Debug / playtest hooks (read-only state + a few safe actions for headless testing).
window.__lumen = {
  getState() {
    return {
      mode: world.mode,
      score: world.ledger.score,
      lives: world.moth.lives,
      wave: world.wave,
      combo: world.ledger.combo,
      shardsOnField: world.shards.shards.length,
      orbsOnField: world.orbs.orbs.length,
      waveShards: world.waveShards,
      fps: window.__fps || 0,
    };
  },
  start: startGame,
  hit: applyHit,
  gameOver: enterGameOver,
  world,
};

const params = new URLSearchParams(window.location.search);
const shotParam = Number.parseInt(params.get('shot') || '', 10);
if (shotParam >= 1 && shotParam <= 4) {
  stageShot(shotParam);
  world.renderer.draw(ctx, world);
  syncHud();
  window.__shotReady = true;
}

requestAnimationFrame(frame);
