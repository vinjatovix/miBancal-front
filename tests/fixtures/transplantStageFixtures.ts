import type { TransplantStage } from '../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { DESTINATION_PLACEMENTS } from '../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import {
  openSession,
  TRANSPLANT_PHASES,
  withDestination,
  type TransplantOriginPhase,
  type TransplantSession
} from '../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';

export function buildTransplantSession(
  destinationId: string | null = 'bed-2'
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
        bedType: null,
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
