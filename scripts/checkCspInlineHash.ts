import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  compareHashes,
  declaredScriptHashes,
  extractInlineScripts,
  toCspHash
} from './cspInlineHashes.ts';

const ROOT = process.cwd();
const html = readFileSync(join(ROOT, 'index.html'), 'utf8');
const caddyfile = readFileSync(join(ROOT, 'Caddyfile'), 'utf8');

const expected = [...new Set(extractInlineScripts(html).map(toCspHash))];
const { missing, stale } = compareHashes(
  expected,
  declaredScriptHashes(caddyfile)
);

const findings = [
  ...missing.map(
    (hash) =>
      `Caddyfile - falta el hash ${hash} de un script inline de index.html en script-src`
  ),
  ...stale.map(
    (hash) =>
      `Caddyfile - el hash ${hash} no corresponde a ningún script inline de index.html`
  )
];

if (findings.length > 0) {
  process.stderr.write(`${findings.join('\n')}\n`);
  process.exitCode = 1;
}
