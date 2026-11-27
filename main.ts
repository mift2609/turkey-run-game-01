// Gobble Dash — hand-in program for the turkey-run-game-01 bounty (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in a desktop browser and play;
// it loads nothing from the network). This program is the courier: it copies game/ and
// screenshots/ from this repository into the output directory and writes dossier.json there
// with buildDossier from the vendored make.fun library, so the scorer can rebuild the same
// dossier from the copied files and compare it byte for byte.
//
// In the grader the output directory is /output; anywhere else, point MAKEFUN_OUTPUT_DIR at
// the folder to fill instead:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps, mirrored so a hand-in that the scorer would refuse fails loudly here first.
const GATE = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(from, to) {
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
}

function countFiles(dir) {
  let total = 0;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    total += statSync(path).isDirectory() ? countFiles(path) : 1;
  }
  return total;
}

mkdirSync(outputDir, { recursive: true });
copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));

const shotsFrom = join(repoRoot, 'screenshots');
const shotsTo = join(outputDir, 'screenshots');
mkdirSync(shotsTo, { recursive: true });
if (existsSync(shotsFrom)) cpSync(shotsFrom, shotsTo, { recursive: true });

const dossier = buildDossier(outputDir, GATE);
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(
  `Gobble Dash handed in: ${countFiles(join(outputDir, 'game'))} game files, ` +
    `${countFiles(shotsTo)} screenshots, dossier ${Buffer.byteLength(dossier)} bytes -> ${outputDir}`,
);
