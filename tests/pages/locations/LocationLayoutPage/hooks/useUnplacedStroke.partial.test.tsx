import { act } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import {
  TOAST_VARIANTS,
  toastStore
} from '../../../../../src/shared/toast/toastStore';
import { BRUSH_PATTERNS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import {
  STROKE_BED,
  STROKE_SEEDBED
} from '../../../../fixtures/placeManyFixtures';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { setUpUnplacedStroke } from '../../../../test-utils/unplacedStrokeHarness';

const BED_FILLER = buildCropPlacementItem({
  id: 'filler',
  bedId: STROKE_BED.id,
  position: { x: 100, y: 50 },
  vitalRadius: 200
});

type Setup = ReturnType<typeof setUpUnplacedStroke>;

function strokeTo({ down, move, up }: Setup, x: number): void {
  down(10);
  move(x);
  up();
}

function warnings() {
  return toastStore
    .getSnapshot()
    .map(({ message, variant }) => [message, variant]);
}

function placedIds({ placeUnplaced }: Setup, stroke = 0): readonly string[] {
  return placeUnplaced.mock.calls[stroke][0].map(({ cropId }) => cropId);
}

afterEach(() => act(() => toastStore.clearToasts()));

describe('useUnplacedStroke with crops left', () => {
  it('places the first ones and warns about the rest', () => {
    const setup = setUpUnplacedStroke();

    strokeTo(setup, 45);

    expect(placedIds(setup)).toEqual(['crop-1', 'crop-2', 'crop-3', 'crop-4']);
    expect(warnings()).toEqual([
      ['Cultivos colocados: 4 de 6. Faltan 2.', TOAST_VARIANTS.warning]
    ]);
  });

  it('warns in the singular about one crop left', () => {
    strokeTo(setUpUnplacedStroke(), 56);

    expect(warnings()).toEqual([
      ['Cultivos colocados: 5 de 6. Falta 1.', TOAST_VARIANTS.warning]
    ]);
  });

  it.each([
    [[5, 5], 'Ningún cultivo cabe en el trazo. Faltan 2.'],
    [[5], 'El cultivo no cabe en el trazo. Falta 1.']
  ])('places nothing in a full bed with radii %j', (radii, message) => {
    const setup = setUpUnplacedStroke({ radii, placed: [BED_FILLER] });

    strokeTo(setup, 190);

    expect(setup.placeUnplaced).not.toHaveBeenCalled();
    expect(setup.result.current.unplacedStroke.isActive).toBe(true);
    expect(warnings()).toEqual([[message, TOAST_VARIANTS.warning]]);
  });

  it('does not warn when every crop fits', () => {
    strokeTo(setUpUnplacedStroke(), 190);

    expect(warnings()).toEqual([]);
  });

  it('continues with the crops left', () => {
    const setup = setUpUnplacedStroke({
      radii: [5, 5, 5],
      pattern: BRUSH_PATTERNS.staggeredTriangle
    });
    strokeTo(setup, 10);

    setup.down(100);
    setup.move(190);
    setup.up();

    expect(placedIds(setup)).toEqual(['crop-1']);
    expect(placedIds(setup, 1)).toEqual(['crop-2', 'crop-3']);
  });

  it('recovers the crops of an undone stroke, still marked', () => {
    const setup = setUpUnplacedStroke();
    strokeTo(setup, 190);
    expect(setup.result.current.unplacedStroke.isActive).toBe(false);

    act(() => setup.result.current.undoAll());

    expect(setup.result.current.unplacedStroke.isActive).toBe(true);
    strokeTo(setup, 190);
    expect(placedIds(setup, 1)).toHaveLength(6);
  });
});

describe('useUnplacedStroke one by one', () => {
  const pattern = BRUSH_PATTERNS.individual;

  it('places the next crop of the list with each tap, without warnings', () => {
    const setup = setUpUnplacedStroke({ pattern });

    [10, 60, 110].forEach((x) => {
      setup.down(x);
      setup.up();
    });

    expect(setup.placeUnplaced.mock.calls.map(([placed]) => placed)).toEqual([
      [{ cropId: 'crop-1', position: { x: 10, y: 50 } }],
      [{ cropId: 'crop-2', position: { x: 60, y: 50 } }],
      [{ cropId: 'crop-3', position: { x: 110, y: 50 } }]
    ]);
    expect(warnings()).toEqual([]);
  });

  it('warns when the crop does not fit', () => {
    const setup = setUpUnplacedStroke({ pattern, placed: [BED_FILLER] });

    strokeTo(setup, 60);

    expect(setup.placeUnplaced).not.toHaveBeenCalled();
    expect(warnings()).toEqual([
      ['Ningún cultivo cabe en el trazo. Faltan 6.', TOAST_VARIANTS.warning]
    ]);
  });

  it('warns about the crops left in a seedbed', () => {
    const setup = setUpUnplacedStroke({
      pattern,
      bed: STROKE_SEEDBED,
      radii: Array<number>(38).fill(1)
    });

    strokeTo(setup, 50);

    expect(placedIds(setup)).toHaveLength(37);
    expect(warnings()).toEqual([
      ['Cultivos colocados: 37 de 38. Falta 1.', TOAST_VARIANTS.warning]
    ]);
  });
});
