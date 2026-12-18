import { t } from '../../../../i18n/core/t';
import type { LayoutConflict } from '../../../../shared/errors/layoutConflict';
import type { EnvironmentChange } from '../../../../shared/utils/greenhouse/environmentChanges';

export type NameOf = (id: string) => string;

function knownName(id: string | undefined, nameOf: NameOf): string | null {
  if (!id) return null;
  const name = nameOf(id);
  return name === id ? null : name;
}

function allKnown(
  ids: readonly (string | undefined)[],
  nameOf: NameOf
): boolean {
  return ids.every((id) => knownName(id, nameOf) !== null);
}

export function greenhouseOverlapMessage(
  a: string,
  b: string,
  nameOf: NameOf
): string {
  return t('bed.layout.greenhouse.overlap', { a: nameOf(a), b: nameOf(b) });
}

export function wallCrossingMessage(
  bedId: string,
  greenhouseId: string,
  nameOf: NameOf
): string {
  return t('bed.layout.greenhouse.wall_crossing', {
    bed: nameOf(bedId),
    greenhouse: nameOf(greenhouseId)
  });
}

export function ruleConflictMessage(
  conflict: LayoutConflict,
  nameOf: NameOf
): string {
  if (conflict.cause === 'greenhouseOverlap') {
    const ids = [conflict.greenhouseId, conflict.otherGreenhouseId];
    if (!allKnown(ids, nameOf)) {
      return t('bed.layout.greenhouse.overlap_unnamed');
    }
    return greenhouseOverlapMessage(
      conflict.greenhouseId ?? '',
      conflict.otherGreenhouseId ?? '',
      nameOf
    );
  }
  if (conflict.cause === 'structureBoundary') {
    const ids = [conflict.bedId, conflict.greenhouseId];
    if (!allKnown(ids, nameOf)) {
      return t('bed.layout.greenhouse.wall_crossing_unnamed');
    }
    return wallCrossingMessage(
      conflict.bedId ?? '',
      conflict.greenhouseId ?? '',
      nameOf
    );
  }
  const names = [conflict.bedId, conflict.otherBedId]
    .map((id) => knownName(id, nameOf))
    .filter((name) => name !== null);
  return names.length >= 2
    ? t('bed.layout.overlap_error_named', { names: names.join(', ') })
    : t('bed.layout.overlap_error');
}

export function environmentChangedMessage(
  changes: readonly EnvironmentChange[]
): string | null {
  const [first] = changes;
  if (!first) return null;
  if (changes.length === 1) {
    return t('bed.layout.greenhouse.environment_changed_one', {
      name: first.name
    });
  }
  return t('bed.layout.greenhouse.environment_changed_other', {
    count: changes.length,
    names: changes.map((change) => change.name).join(', ')
  });
}
