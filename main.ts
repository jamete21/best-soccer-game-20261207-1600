// main.ts — the hand-in program for Ember Cup Soccer.
//
// It takes the game and its screenshots from this repository and lays them
// out in the output directory, then writes the dossier the judge reads.
// The output directory starts empty, so there is nothing to clear first;
// the program only creates directories and copies files into it. Every
// path above is anchored at this file's own location, never at the
// process working directory, so the grader may run it from anywhere.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoRoot = dirname(fileURLToPath(import.meta.url));
const gameSource = join(repoRoot, 'game');
const shotsSource = join(repoRoot, 'screenshots');

const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const gameOut = join(outputDir, 'game');
const shotsOut = join(outputDir, 'screenshots');

mkdirSync(gameOut, { recursive: true });
mkdirSync(shotsOut, { recursive: true });

cpSync(gameSource, gameOut, { recursive: true });
cpSync(shotsSource, shotsOut, { recursive: true });

const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});

writeFileSync(join(outputDir, 'dossier.json'), dossier);
