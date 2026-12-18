// Yokai Lantern Duel — submission packer
//
// This entrypoint assembles everything the judges need to look at:
// the playable browser game, the four preview stills, and a
// dossier.json manifest produced by the vendored builder. It
// copies the local game/ and screenshots/ folders into the
// output directory and then asks the vendor code to describe
// what it finds there. Nothing here talks to the network; the
// whole job is a local copy plus one manifest write.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function tallyFiles(folder: string): number {
  let total = 0;
  for (const entry of readdirSync(folder, { withFileTypes: true })) {
    total += entry.isDirectory() ? tallyFiles(join(folder, entry.name)) : 1;
  }
  return total;
}

function announceShots(folder: string): void {
  const n = existsSync(folder) ? tallyFiles(folder) : 0;
  console.log(`[pack] screenshots handed over: ${n} file(s)`);
}

function copyTree(from: string, to: string): void {
  cpSync(from, to, { recursive: true });
}

mkdirSync(outDir, { recursive: true });

copyTree(join(here, 'game'), join(outDir, 'game'));

const shotsIn = join(here, 'screenshots');
const shotsOut = join(outDir, 'screenshots');
mkdirSync(shotsOut, { recursive: true });
if (existsSync(shotsIn)) {
  copyTree(shotsIn, shotsOut);
}
announceShots(shotsOut);

try {
  const dossierText = await buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossierText);
  console.log('[pack] dossier.json written — Yokai Lantern Duel is ready for judging.');
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`[pack] The dossier builder refused this bundle: ${err.message}`);
    console.error('[pack] Fix the item named above and run the packer again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
