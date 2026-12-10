const EXPORT_DISPOSITION_PATTERN =
  /^attachment; filename="(agro-data-export-\d{4}-\d{2}-\d{2}\.json)"$/;

export function parseExportFileName(header: string | null): string | null {
  if (header === null) return null;
  return EXPORT_DISPOSITION_PATTERN.exec(header)?.[1] ?? null;
}

export function buildFallbackExportFileName(now: Date): string {
  return `agro-data-export-${now.toISOString().slice(0, 10)}.json`;
}

export function resolveExportFileName(
  header: string | null,
  now: Date
): string {
  return parseExportFileName(header) ?? buildFallbackExportFileName(now);
}
