import type { Finding } from './findings.ts';

export const JS_BUDGET_GZIP = 150 * 1024;
export const CSS_BUDGET_GZIP = 20 * 1024;
export const CATALOG_MARKER = 'design-system-catalog';

export interface ManifestChunk {
  readonly file: string;
  readonly isEntry?: boolean;
  readonly isDynamicEntry?: boolean;
  readonly imports?: string[];
  readonly dynamicImports?: string[];
  readonly css?: string[];
}

export type Manifest = Record<string, ManifestChunk>;

export interface EagerFiles {
  readonly js: string[];
  readonly css: string[];
}

function eagerKeys(manifest: Manifest): Set<string> {
  const visited = new Set<string>();
  const queue = Object.keys(manifest).filter(
    (key) => manifest[key].isEntry && !manifest[key].isDynamicEntry
  );
  while (queue.length > 0) {
    const key = queue.shift() as string;
    if (visited.has(key) || !manifest[key]) continue;
    visited.add(key);
    queue.push(...(manifest[key].imports ?? []));
  }
  return visited;
}

function sorted(values: Iterable<string>): string[] {
  return [...new Set(values)].sort();
}

export function eagerFiles(manifest: Manifest): EagerFiles {
  const keys = [...eagerKeys(manifest)];
  const js = keys.map((key) => manifest[key].file);
  const css = keys.flatMap((key) => manifest[key].css ?? []);
  return { js: sorted(js), css: sorted(css) };
}

function overBudget(type: string, size: number, budget: number): Finding[] {
  if (size <= budget) return [];
  return [
    {
      message: `${type} eager ${size} bytes gzip exceeds the budget of ${budget} bytes`
    }
  ];
}

export function budgetFindings(sizes: { js: number; css: number }): Finding[] {
  return [
    ...overBudget('JS', sizes.js, JS_BUDGET_GZIP),
    ...overBudget('CSS', sizes.css, CSS_BUDGET_GZIP)
  ];
}

function usageLine(type: string, size: number, budget: number): string {
  const kib = (bytes: number): string => (bytes / 1024).toFixed(1);
  return `Initial ${type}: ${kib(size)} of ${kib(budget)} KiB, ${kib(budget - size)} left`;
}

export function budgetUsage(sizes: { js: number; css: number }): string[] {
  return [
    usageLine('JS', sizes.js, JS_BUDGET_GZIP),
    usageLine('CSS', sizes.css, CSS_BUDGET_GZIP)
  ];
}

export function catalogMarkerFindings(
  files: readonly { readonly path: string; readonly content: string }[]
): Finding[] {
  const findings: Finding[] = [];
  for (const file of files) {
    if (file.content.includes(CATALOG_MARKER)) {
      findings.push({
        file: file.path,
        message: `The design catalog (${CATALOG_MARKER}) must not be included in production: ${file.path}`
      });
    }
  }
  return findings;
}
