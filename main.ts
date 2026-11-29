import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

const caps: DossierCaps = { text_max_bytes: 163840, screenshots: { max: 4, max_bytes: 262144 }, game_max_files: 993, game_max_bytes: 50331648, game_path_max_bytes: GAME_PATH_MAX_BYTES };
try { writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps)); }
catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const shown = (v: number) => v.toLocaleString('en-US');
  const tree = join(dir, 'game');
  try {
    let entries = 0; let bytes = 0; const stack = [''];
    while (stack.length) {
      const rel = stack.pop()!;
      for (const entry of readdirSync(rel ? join(tree, rel) : tree, { withFileTypes: true })) {
        const name = rel ? `${rel}/${entry.name}` : entry.name; entries++;
        if (Buffer.byteLength(name) > (caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES)) found.push(`game/${name}: path is too long`);
        const stat = lstatSync(join(tree, name));
        if (stat.isDirectory()) stack.push(name); else if (stat.isFile()) bytes += stat.size;
      }
    }
    if (entries > (caps.game_max_files ?? Infinity)) found.push(`game/: ${shown(entries)} entries (max ${shown(caps.game_max_files ?? Infinity)})`);
    if (bytes > (caps.game_max_bytes ?? Infinity)) found.push(`game/: ${shown(bytes)} bytes (max ${shown(caps.game_max_bytes ?? Infinity)})`);
  } catch { found.push('game/: cannot inspect'); }
  if (!existsSync(join(tree, 'index.html'))) found.push('game/index.html is missing');
  if (found.length === 0) found.push(err.message);
  return `main.ts: dossier refused\n${found.map((line) => `  ${line}`).join('\n')}\n(buildDossier: ${err.message})`;
}
