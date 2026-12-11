import { createHash } from 'node:crypto';

const SCRIPT_PATTERN = /<script\b([^>]*)>([\s\S]*?)<\/script>/g;
const SRC_ATTRIBUTE = /\bsrc\s*=/;
const DECLARED_HASH_PATTERN = /'sha256-[A-Za-z0-9+/=]+'/g;

export interface HashComparison {
  readonly missing: string[];
  readonly stale: string[];
}

export function extractInlineScripts(html: string): string[] {
  return [...html.matchAll(SCRIPT_PATTERN)]
    .filter(([, attributes]) => !SRC_ATTRIBUTE.test(attributes))
    .map(([, , content]) => content);
}

export function toCspHash(content: string): string {
  const digest = createHash('sha256').update(content).digest('base64');
  return `'sha256-${digest}'`;
}

export function declaredScriptHashes(caddyfile: string): string[] {
  return caddyfile.match(DECLARED_HASH_PATTERN) ?? [];
}

export function compareHashes(
  expected: readonly string[],
  declared: readonly string[]
): HashComparison {
  return {
    missing: expected.filter((hash) => !declared.includes(hash)),
    stale: declared.filter((hash) => !expected.includes(hash))
  };
}
