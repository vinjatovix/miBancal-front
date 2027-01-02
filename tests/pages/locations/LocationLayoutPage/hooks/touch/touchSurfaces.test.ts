import { describe, expect, it } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import { TOUCH_SHEETS } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/touch/touchSheets';
import {
  isSheetOffered,
  TOUCH_BARS,
  touchSurfacesFor,
  type TouchSurfaceInput
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/touch/touchSurfaces';

const SHEETS = Object.values(TOUCH_SHEETS);

function surfacesOf(overrides: Partial<TouchSurfaceInput> = {}) {
  return touchSurfacesFor({
    mode: LAYOUT_MODES.plants,
    isPlacing: false,
    hasSelection: false,
    hasPlant: false,
    unplacedCropCount: 4,
    unplacedItemCount: 2,
    isDirty: false,
    ...overrides
  });
}

function offeredSheets(overrides: Partial<TouchSurfaceInput> = {}) {
  const surfaces = surfacesOf(overrides);
  return SHEETS.filter((sheet) => isSheetOffered(sheet, surfaces));
}

describe('touchSurfacesFor', () => {
  it('offers the catalog and the unplaced crops while planting', () => {
    expect(surfacesOf()).toMatchObject({
      topBar: TOUCH_BARS.rest,
      bottomBar: TOUCH_BARS.rest,
      offersCatalog: true,
      unplacedCropCount: 4,
      unplacedItemCount: 0,
      offersSave: false
    });
  });

  it.each([LAYOUT_MODES.read, LAYOUT_MODES.position])(
    'offers only the unplaced beds in the %s mode',
    (mode) => {
      expect(surfacesOf({ mode })).toMatchObject({
        bottomBar: TOUCH_BARS.rest,
        offersCatalog: false,
        unplacedCropCount: 0,
        unplacedItemCount: 2
      });
    }
  );

  it('has no bottom bar when there is nothing to do', () => {
    expect(
      surfacesOf({ mode: LAYOUT_MODES.read, unplacedItemCount: 0 }).bottomBar
    ).toBe(TOUCH_BARS.none);
  });

  it('offers saving only with changes', () => {
    expect(
      surfacesOf({
        mode: LAYOUT_MODES.position,
        unplacedItemCount: 0,
        isDirty: true
      })
    ).toMatchObject({ bottomBar: TOUCH_BARS.rest, offersSave: true });
  });

  it('leaves only the placing bars while placing', () => {
    expect(surfacesOf({ isPlacing: true, isDirty: true })).toMatchObject({
      topBar: TOUCH_BARS.placing,
      bottomBar: TOUCH_BARS.placing,
      offersCatalog: false,
      offersSave: false
    });
  });

  it('shows the actions of the selection and keeps saving at hand', () => {
    expect(surfacesOf({ hasSelection: true, isDirty: true })).toMatchObject({
      topBar: TOUCH_BARS.rest,
      bottomBar: TOUCH_BARS.selection,
      offersCatalog: false,
      unplacedCropCount: 0,
      offersSave: true,
      locksHistory: false
    });
  });

  it('goes on placing even with a selection', () => {
    expect(surfacesOf({ isPlacing: true, hasSelection: true }).bottomBar).toBe(
      TOUCH_BARS.placing
    );
  });
});

describe('isSheetOffered', () => {
  it('offers the data of a new crop only with a plant', () => {
    expect(offeredSheets()).not.toContain(TOUCH_SHEETS.newCrop);
    expect(offeredSheets({ hasPlant: true })).toContain(TOUCH_SHEETS.newCrop);
  });

  it.each([
    {
      situation: 'planting',
      input: {},
      sheets: [
        TOUCH_SHEETS.catalog,
        TOUCH_SHEETS.unplacedCrops,
        TOUCH_SHEETS.layers,
        TOUCH_SHEETS.help
      ]
    },
    {
      situation: 'planting with every crop placed',
      input: { unplacedCropCount: 0 },
      sheets: [TOUCH_SHEETS.catalog, TOUCH_SHEETS.layers, TOUCH_SHEETS.help]
    },
    {
      situation: 'looking at the plan',
      input: { mode: LAYOUT_MODES.read },
      sheets: [
        TOUCH_SHEETS.unplacedItems,
        TOUCH_SHEETS.layers,
        TOUCH_SHEETS.help
      ]
    },
    {
      situation: 'something is selected',
      input: { hasSelection: true },
      sheets: [
        TOUCH_SHEETS.layers,
        TOUCH_SHEETS.help,
        TOUCH_SHEETS.selectionActions
      ]
    },
    {
      situation: 'placing',
      input: { isPlacing: true },
      sheets: [TOUCH_SHEETS.help]
    }
  ])('limits the sheets when $situation', ({ input, sheets }) => {
    expect(offeredSheets(input)).toEqual(sheets);
  });
});
