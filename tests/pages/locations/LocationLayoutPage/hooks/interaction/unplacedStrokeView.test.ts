import { describe, expect, it } from 'vitest';

import {
  areToolsLocked,
  ESCAPE_STEPS,
  escapeStep,
  isCropSelectLocked,
  isGestureInProgress,
  isPatternLocked,
  isUnplacedStrokeInProgress
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import {
  buildBrushState,
  buildSelectState,
  buildStrokeState,
  buildTransplantState,
  buildUnplacedStrokeState
} from '../../../../../fixtures/layoutInteractionFixtures';

const marked = buildBrushState({ selectedCropIds: new Set(['crop-1']) });
const stroking = buildUnplacedStrokeState();

describe('the stroke of marked crops', () => {
  it('is told apart from the other gestures', () => {
    expect(isUnplacedStrokeInProgress(stroking)).toBe(true);
    [marked, buildStrokeState(), buildSelectState(), undefined].forEach(
      (state) => expect(isUnplacedStrokeInProgress(state)).toBe(false)
    );
  });

  it('locks the patterns and the list only while it lasts', () => {
    expect([stroking, marked].map(isPatternLocked)).toEqual([true, false]);
    expect([stroking, marked].map(isCropSelectLocked)).toEqual([true, false]);
  });

  it('leaves the tools free', () => {
    expect(areToolsLocked(stroking)).toBe(false);
  });

  it('counts as a gesture', () => {
    expect([stroking, marked].map(isGestureInProgress)).toEqual([true, false]);
  });

  it('gives Escape the gesture first and then the marks', () => {
    const steps = [stroking, marked].map((state) =>
      escapeStep(state, { isSaving: false })
    );

    expect(steps).toEqual([
      ESCAPE_STEPS.cancelGesture,
      ESCAPE_STEPS.clearSelection
    ]);
  });
});

it('locks the patterns during a transplant', () => {
  expect(isPatternLocked(buildTransplantState())).toBe(true);
});
