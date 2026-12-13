// LANTERN DEEP — hand-in program for make.fun's "Make the best maze game"
// bounty ($100). The game itself is the game/ folder beside this file:
// one static page a desktop browser plays offline (keyboard + mouse,
// no library, no network request). This program copies game/ and
// screenshots/ to /output and writes /output/dossier.json, the summary
// the judge reads, using the vendored make.fun library.
//
// Play it locally:  node serve.ts   then open http://localhost:8080
// Rebuild out/ locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: text_max_bytes shapes the dossier bytes; the rest
// refuse an entry the scorer would refuse anyway (over 4 screenshots or
// one over 256 KiB; over 993 entries or 48 MiB under game/).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to', out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every one so a local
  // run shows the whole fix list at once.
  console.error('main.ts: no dossier.json written — refusals:');
  for (const line of dossierRefusals(out)) console.error('  ' + line);
  console.error('  (first refusal: ' + err.message + ')');
  process.exitCode = 1;
}

function dossierRefusals(dir: string): string[] {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');
  let gameEntries = 0;
  let gameBytes = 0;
  try {
    const walk = (path: string, rel: string): void => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const relPath = rel === '' ? entry.name : rel + '/' + entry.name;
        gameEntries += 1;
        if (Buffer.byteLength(relPath) > GAME_PATH_MAX_BYTES)
          found.push('game/' + relPath + ' path over ' + n(GAME_PATH_MAX_BYTES) + ' bytes');
        const full = join(path, entry.name);
        if (entry.isDirectory()) walk(full, relPath);
        else if (entry.isFile()) gameBytes += lstatSync(full).size;
        else found.push('game/' + relPath + ' is not a plain file or directory');
      }
    };
    walk(gameDir, '');
  } catch {
    found.push('game/ is missing or not a directory');
  }
  if (gameEntries > 993) found.push('game/ has ' + n(gameEntries) + ' entries (max 993)');
  if (gameBytes > 50331648) found.push('game/ is ' + n(gameBytes) + ' bytes (max 50,331,648)');
  const indexPath = join(gameDir, 'index.html');
  if (!existsSync(indexPath)) found.push('game/index.html is missing');
  else if (lstatSync(indexPath).size > INDEX_HTML_MAX_BYTES)
    found.push('game/index.html is ' + n(lstatSync(indexPath).size) + ' bytes (max ' + n(INDEX_HTML_MAX_BYTES) + ')');

  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  try {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES))
      found.push('screenshots/ has ' + shots.length + ' files (max ' + DOSSIER_MAX_IMAGES + ')');
    for (const name of shots) {
      const shotPath = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name))
        found.push('screenshots/' + name + ' has an invalid name');
      const bytes = lstatSync(shotPath).size;
      const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
      if (bytes > maxShotBytes)
        found.push('screenshots/' + name + ' is ' + n(bytes) + ' bytes (max ' + n(maxShotBytes) + ')');
      const head = Buffer.alloc(8);
      const fd = openSync(shotPath, 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff))
        found.push('screenshots/' + name + ' is neither PNG nor JPEG');
    }
  } catch {
    found.push('screenshots/ is missing or not a directory');
  }
  return found;
}
