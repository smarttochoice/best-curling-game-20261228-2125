// LANTERN HOUSE entrypoint (Node 22, standard library only).
// Copies game/ and screenshots/ beside this file into /output and writes
// /output/dossier.json with the vendored make.fun library, refusing with a
// readable report when a cap is broken. Outside the grader,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  console.log(`Lantern House handed in: game/ copied, ${shots.length} screenshots, dossier ${Buffer.byteLength(dossier)} bytes.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: dossier refused: ${err.message}`);
  for (const line of refusalLines(out, caps)) console.error(`  ${line}`);
  process.exitCode = 1;
}

// Name every cap the tree breaks, so a local run shows the whole repair list
// at once instead of one refusal at a time.
function refusalLines(dir: string, caps: DossierCaps): string[] {
  const lines: string[] = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const stack = [''];
  while (stack.length) {
    const rel = stack.pop() as string;
    let listing;
    try { listing = readdirSync(rel ? join(gameDir, rel) : gameDir, { withFileTypes: true }); }
    catch { lines.push(`game/${rel} cannot be read`); continue; }
    for (const e of listing) {
      const path = rel ? `${rel}/${e.name}` : e.name;
      entries++;
      if (Buffer.byteLength(path) > (caps.game_path_max_bytes ?? 1000)) lines.push(`game/${path} path too long`);
      const st = lstatSync(join(gameDir, path));
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) bytes += st.size;
      else lines.push(`game/${path} is not a plain file`);
    }
  }
  if (entries > (caps.game_max_files ?? 993)) lines.push(`game/ has ${entries} entries (max ${caps.game_max_files})`);
  if (bytes > (caps.game_max_bytes ?? 50331648)) lines.push(`game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);
  const shotsDir = join(dir, 'screenshots');
  if (existsSync(shotsDir)) {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length > 4) lines.push(`screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) lines.push(`screenshots/${name} is ${size} bytes (max 262144)`);
    }
  } else {
    lines.push('screenshots/ is missing');
  }
  return lines;
}
