// Gobble Run — Gertie's Great Escape: hand-in program (Node 22, standard library only).
//
// The game itself is the static site in game/ (game/index.html plus its ES modules; it plays
// offline in a desktop browser and loads nothing from the network). This program delivers it:
// it copies game/ and screenshots/ from beside this file into the output directory and writes
// dossier.json there with buildDossier from the vendored make.fun library, byte for byte the
// summary the judge's gate rebuilds and compares.
//
// In the grader the output directory is /output; anywhere else MAKEFUN_OUTPUT_DIR names it:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the result by serving out/game/ with any static file server (see serve.ts).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });

mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
const shotsDir = join(repoDir, 'screenshots');
if (existsSync(shotsDir)) {
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
}

// The caps below are the scorer's own limits for this bounty: at most 4 screenshots of at
// most 256 KiB each, at most 993 files and 48 MiB under game/, no game path over 1000 bytes.
// text_max_bytes is the one that shapes the dossier bytes the gate compares.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);
