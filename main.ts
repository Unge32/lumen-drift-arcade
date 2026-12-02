// main.ts — LUMEN DRIFT hand-in program (Node 22, standard library only).
// Copies game/ and screenshots/ from this repository to the output directory
// (/output on the grader, MAKEFUN_OUTPUT_DIR outside it) and writes
// /output/dossier.json with buildDossier from vendor/makefun-game.ts.
// Deterministic: files are copied in sorted order, no timestamps are written,
// so two runs produce byte-identical output.
import { buildDossier } from './vendor/makefun-game.ts';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTreeSorted(sourceDir, targetDir) {
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const source = join(sourceDir, entry);
    const target = join(targetDir, entry);
    if (statSync(source).isDirectory()) {
      copyTreeSorted(source, target);
    } else {
      cpSync(source, target);
    }
  }
}

const gameOut = join(outDir, 'game');
const shotsOut = join(outDir, 'screenshots');
rmSync(gameOut, { recursive: true, force: true });
rmSync(shotsOut, { recursive: true, force: true });
copyTreeSorted(join(repoRoot, 'game'), gameOut);
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTreeSorted(join(repoRoot, 'screenshots'), shotsOut);
}

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, 'dossier.json'), dossier);
