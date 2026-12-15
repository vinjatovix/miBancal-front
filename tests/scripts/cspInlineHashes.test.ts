import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';

import {
  compareHashes,
  declaredScriptHashes,
  extractInlineScripts,
  toCspHash
} from '../../scripts/cspInlineHashes';

const THEME_SCRIPT = `
      (function () {
        document.documentElement.dataset.theme = 'dark';
      })();
    `;

const HTML = `<!doctype html>
<html>
  <head>
    <script>${THEME_SCRIPT}</script>
    <script type="module" src="/src/main.tsx"></script>
  </head>
  <body><script data-kind="inline">window.ready = true;</script></body>
</html>`;

function expectedHash(content: string): string {
  return `'sha256-${createHash('sha256').update(content).digest('base64')}'`;
}

describe('extractInlineScripts', () => {
  it('returns the exact content of every script without src', () => {
    const scripts = extractInlineScripts(HTML);

    expect(scripts).toEqual([THEME_SCRIPT, 'window.ready = true;']);
  });

  it('ignores module scripts loaded from a src attribute', () => {
    const scripts = extractInlineScripts(
      '<script type="module" src="/a.js"></script><script src="/b.js"></script>'
    );

    expect(scripts).toEqual([]);
  });
});

describe('toCspHash', () => {
  it('returns the quoted sha256 source expression of the exact content', () => {
    const hash = toCspHash(THEME_SCRIPT);

    expect(hash).toBe(expectedHash(THEME_SCRIPT));
  });

  it('changes when a single whitespace character is added', () => {
    const hash = toCspHash(`${THEME_SCRIPT} `);

    expect(hash).not.toBe(toCspHash(THEME_SCRIPT));
  });
});

describe('declaredScriptHashes', () => {
  it('extracts every sha256 source expression of the server configuration', () => {
    const caddyfile = `header Content-Security-Policy "script-src 'self' 'sha256-abc+/=' 'sha256-def='; style-src 'self'"`;

    const hashes = declaredScriptHashes(caddyfile);

    expect(hashes).toEqual(["'sha256-abc+/='", "'sha256-def='"]);
  });
});

describe('compareHashes', () => {
  it('reports nothing when the expected and declared hashes match', () => {
    const result = compareHashes(["'sha256-a='"], ["'sha256-a='"]);

    expect(result).toEqual({ missing: [], stale: [] });
  });

  it('reports missing and stale hashes', () => {
    const result = compareHashes(
      ["'sha256-new='", "'sha256-kept='"],
      ["'sha256-kept='", "'sha256-old='"]
    );

    expect(result).toEqual({
      missing: ["'sha256-new='"],
      stale: ["'sha256-old='"]
    });
  });
});
