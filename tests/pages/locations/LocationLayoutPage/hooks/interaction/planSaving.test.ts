import { describe, expect, it } from 'vitest';

import {
  canStartSaving,
  isPlanLocked
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/planSaving';
import { SAVE_PHASES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import {
  buildBedRotationState,
  buildBrushState,
  buildCatalogDragState,
  buildGroupDragState,
  buildItemDragState,
  buildMarqueeState,
  buildPositionState,
  buildReadState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';

const LOCKED = [
  SAVE_PHASES.saving,
  SAVE_PHASES.savedReloading,
  SAVE_PHASES.savedAwaitingReload
];
const FREE = [SAVE_PHASES.idle, SAVE_PHASES.failedAwaitingReload];

describe('isPlanLocked', () => {
  it.each(LOCKED)('locks the plan in the phase %s', (saving) => {
    expect(isPlanLocked(buildBrushState({ saving }))).toBe(true);
  });

  it.each(FREE)('leaves the plan free in the phase %s', (saving) => {
    expect(isPlanLocked(buildBrushState({ saving }))).toBe(false);
  });

  it('leaves the plan free without an interaction', () => {
    expect(isPlanLocked(undefined)).toBe(false);
  });
});

describe('canStartSaving', () => {
  it.each(LOCKED)('refuses in the phase %s', (saving) => {
    expect(canStartSaving(buildPositionState({ saving }))).toBe(false);
    expect(canStartSaving(buildSelectState({ saving }))).toBe(false);
  });

  it.each([
    ['an item drag', buildItemDragState()],
    ['a bed rotation', buildBedRotationState()],
    ['a marquee', buildMarqueeState()],
    ['a group drag', buildGroupDragState()],
    ['a stroke', buildStrokeState()],
    ['a stroke of unplaced crops', buildUnplacedStrokeState()],
    ['a catalog drag', buildCatalogDragState()],
    ['a transplant', buildTransplantState()]
  ])('refuses with %s in progress', (_name, state) => {
    expect(canStartSaving(state)).toBe(false);
  });

  it.each(FREE)('accepts at rest in the phase %s', (saving) => {
    expect(canStartSaving(buildReadState({ saving }))).toBe(true);
    expect(canStartSaving(buildPositionState({ saving }))).toBe(true);
    expect(canStartSaving(buildSelectState({ saving }))).toBe(true);
    expect(canStartSaving(buildBrushState({ saving }))).toBe(true);
  });
});
