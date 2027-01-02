import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  ITEM_KINDS,
  type ResolvedBed
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { ITEM_GESTURES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/gestureTypes';
import { itemGestureOf } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/interactionView';
import { useLayoutInteraction } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/useLayoutInteraction';
import { useBedTurn } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useBedTurn';
import { useLayoutVisibilityControls } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutVisibilityControls';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildPositionState } from '../../../../fixtures/layoutInteractionFixtures';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/locations.service', () => ({
  updateLocation: vi.fn()
}));

const BED = buildResolvedBed({
  id: 'bed-1',
  name: 'Suelo',
  width: 100,
  height: 200,
  position: { x: 20, y: 30 },
  rotation: 45
});

function setUp(selectedBed?: ResolvedBed) {
  return renderHook(
    () => {
      const interaction = useLayoutInteraction(
        buildPositionState({ item: { kind: ITEM_KINDS.bed, id: BED.id } })
      );
      const { endBedTurn } = useBedTurn({
        interaction,
        placedBeds: [BED],
        selectedId: BED.id,
        currentPlacement: () => BED,
        rotateBed: vi.fn(),
        pushHistory: vi.fn()
      });
      const controls = useLayoutVisibilityControls({
        locationId: 'loc-1',
        etag: '"1"',
        locationNorthAngle: 0,
        selectedRotation: BED.rotation,
        hasSelectedBed: selectedBed !== undefined,
        onRotationChange: vi.fn(),
        onRotationEnd: endBedTurn,
        selectedBed,
        interaction
      });
      return { interaction, controls };
    },
    { wrapper: createProvidersWrapper(createTestQueryClient()) }
  );
}

describe('useLayoutVisibilityControls - bed rotation gesture', () => {
  it('records the placement before the rotation until it ends', () => {
    const { result } = setUp(BED);

    act(() => result.current.controls.handleBedRotationStart());
    expect(result.current.controls.isBedRotating).toBe(true);
    expect(itemGestureOf(result.current.interaction.state)).toEqual({
      kind: ITEM_GESTURES.bedRotation,
      from: {
        id: BED.id,
        placement: { position: { x: 20, y: 30 }, rotation: 45 }
      }
    });

    act(() => result.current.controls.handleBedRotationEnd());
    expect(result.current.controls.isBedRotating).toBe(false);
    expect(itemGestureOf(result.current.interaction.state)).toBeNull();
  });

  it('starts nothing without a selected bed', () => {
    const { result } = setUp();

    act(() => result.current.controls.handleBedRotationStart());

    expect(itemGestureOf(result.current.interaction.state)).toBeNull();
  });
});
