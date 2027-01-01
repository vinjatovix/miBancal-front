import type { CultivationLogEntry } from '../../../types/CultivationLog/CultivationLogEntry';
import type { RecordCultivationLogEntryRequest } from '../../../types/CultivationLog/CultivationLogRequest';

type Comparable = RecordCultivationLogEntryRequest | CultivationLogEntry;

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .filter(([, inner]) => inner !== undefined)
      .sort(([left], [right]) => left.localeCompare(right))
      .map(([key, inner]) => [key, canonical(inner)])
  );
}

function detailsOf(source: Comparable): unknown {
  const details = 'details' in source ? source.details : undefined;
  const isEmpty =
    details === undefined || Object.keys(canonical(details) ?? {}).length === 0;
  return isEmpty ? undefined : canonical(details);
}

function speciesOf(source: Comparable): string | undefined {
  return 'plantId' in source ? source.plantId : undefined;
}

function placeOf(source: Comparable): readonly string[] {
  if (source.scope === 'bed') {
    return 'bedId' in source && source.bedId ? [source.bedId] : [];
  }
  if (source.scope === 'crops') {
    const bed = 'bedId' in source && source.bedId ? [source.bedId] : [];
    const plants =
      'plantInstanceIds' in source && source.plantInstanceIds
        ? source.plantInstanceIds
        : [];
    return [...bed, ...plants];
  }
  if ('plantInstanceId' in source && source.plantInstanceId) {
    return [source.plantInstanceId];
  }
  return [];
}

function comparableOf(source: Comparable): string {
  return JSON.stringify(
    canonical({
      type: source.type,
      scope: source.scope,
      date: source.date,
      place: placeOf(source),
      plantId: speciesOf(source),
      notes: source.notes || undefined,
      details: detailsOf(source)
    })
  );
}

export function matchesRecordedEntry(
  request: RecordCultivationLogEntryRequest,
  entry: CultivationLogEntry
): boolean {
  return comparableOf(request) === comparableOf(entry);
}
