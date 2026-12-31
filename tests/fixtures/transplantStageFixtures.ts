import type { TransplantStage } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { DESTINATION_PLACEMENTS } from '../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import {
  openSession,
  TRANSPLANT_PHASES,
  withDestination,
  type TransplantOriginPhase,
  type TransplantSession
} from '../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
import type { BedType } from '../../src/types/Bed/Bed';

export function buildTransplantSession(
  destinationId: string | null = 'bed-2',
  bedType: BedType | null = null
): TransplantSession {
  const session = openSession(
    {
      items: [],
      excluded: { notLiving: 0, entersLater: 0 },
      tooMany: false,
      minDay: null,
      maxDay: '2026-05-10',
      selectionBedIds: new Set(['bed-1']),
      sourceBedIds: new Set(['bed-1'])
    },
    '2026-05-10'
  );
  return destinationId === null
    ? session
    : withDestination(session, {
        id: destinationId,
        name: 'Bancal grande',
        bedType,
        locationId: 'location-1',
        locationName: 'Huerto',
        placement: DESTINATION_PLACEMENTS.here
      });
}

export const TRANSPLANT_STAGES = {
  choosing: (session = buildTransplantSession()): TransplantStage => ({
    phase: TRANSPLANT_PHASES.choosing,
    session
  }),
  placing: (session = buildTransplantSession()): TransplantStage => ({
    phase: TRANSPLANT_PHASES.placing,
    session,
    track: null
  }),
  drawing: (session = buildTransplantSession()): TransplantStage => ({
    phase: TRANSPLANT_PHASES.placing,
    session,
    track: { from: { x: 10, y: 10 }, to: { x: 40, y: 10 }, cropId: null }
  }),
  resolvingPending: (session = buildTransplantSession()): TransplantStage => ({
    phase: TRANSPLANT_PHASES.resolvingPending,
    session
  }),
  submitting: (
    from: TransplantOriginPhase = TRANSPLANT_PHASES.placing,
    session = buildTransplantSession()
  ): TransplantStage => ({
    phase: TRANSPLANT_PHASES.submitting,
    session,
    from
  }),
  done: (): TransplantStage => ({
    phase: TRANSPLANT_PHASES.done,
    outcome: {
      count: 1,
      bedName: 'Bancal grande',
      locationId: 'location-2',
      locationName: 'Finca',
      isElsewhere: true
    }
  })
} as const;
