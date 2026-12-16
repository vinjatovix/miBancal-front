import { useMemo } from 'react';

import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import { findLayoutViolations } from '../../../../shared/utils/greenhouse/layoutRules';
import { findDraftOverlaps } from './layoutDraftOverlaps';
import {
  greenhouseOverlapMessage,
  wallCrossingMessage,
  type NameOf
} from './layoutConflictMessages';
import type { ServerConflictMarks } from './useLayoutSaveMutation';

export interface LayoutConflictsInput {
  readonly placedBeds: readonly ResolvedBed[];
  readonly placedGreenhouses: readonly ResolvedGreenhouse[];
  readonly serverMarks: ServerConflictMarks;
  readonly nameOf: NameOf;
}

export interface LayoutConflicts {
  readonly conflictingBedIds: readonly string[];
  readonly conflictingGreenhouseIds: readonly string[];
  readonly blockingMessage: string | null;
}

function bedOverlapMessage(bedIds: readonly string[], nameOf: NameOf) {
  return bedIds.length >= 2
    ? t('bed.layout.overlap_error_named', {
        names: bedIds.map(nameOf).join(', ')
      })
    : t('bed.layout.overlap_error');
}

function summarize(messages: readonly string[]): string | null {
  if (messages.length === 0) return null;
  if (messages.length === 1) return messages[0] ?? null;
  const rest = messages.length - 1;
  const more =
    rest === 1
      ? t('bed.layout.greenhouse.more_conflicts_one')
      : t('bed.layout.greenhouse.more_conflicts_many', { count: rest });
  return `${messages[0] ?? ''} ${more}`;
}

export function useLayoutConflicts({
  placedBeds,
  placedGreenhouses,
  serverMarks,
  nameOf
}: LayoutConflictsInput): LayoutConflicts {
  const local = useMemo(() => {
    const bedOverlaps = findDraftOverlaps(placedBeds);
    const violations = findLayoutViolations({
      beds: placedBeds,
      greenhouses: placedGreenhouses
    });
    return { bedOverlaps, ...violations };
  }, [placedBeds, placedGreenhouses]);

  return useMemo(() => {
    const { bedOverlaps, greenhouseOverlaps, wallCrossings } = local;
    const messages = [
      ...(bedOverlaps.length > 0
        ? [bedOverlapMessage(bedOverlaps, nameOf)]
        : []),
      ...greenhouseOverlaps.map(([a, b]) =>
        greenhouseOverlapMessage(a, b, nameOf)
      ),
      ...wallCrossings.map(({ bedId, greenhouseId }) =>
        wallCrossingMessage(bedId, greenhouseId, nameOf)
      )
    ];
    return {
      conflictingBedIds: [
        ...new Set([
          ...bedOverlaps,
          ...wallCrossings.map((crossing) => crossing.bedId),
          ...serverMarks.bedIds
        ])
      ],
      conflictingGreenhouseIds: [
        ...new Set([
          ...greenhouseOverlaps.flat(),
          ...wallCrossings.map((crossing) => crossing.greenhouseId),
          ...serverMarks.greenhouseIds
        ])
      ],
      blockingMessage: summarize(messages)
    };
  }, [local, serverMarks, nameOf]);
}
