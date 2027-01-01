import { describe, expect, it } from 'vitest';

import { LAYOUT_SHORTCUTS } from '../../../../../src/components/beds/layout/shortcuts/layoutShortcuts';
import { resolveShortcut } from '../../../../../src/components/beds/layout/shortcuts/shortcutMatching';
import {
  SHORTCUT_SCOPES as SCOPES,
  type ShortcutScope
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import { ITEM_KINDS } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import type { LayoutInteractionState } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/layoutInteractionTypes';
import { scopesFor } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/shortcutScopes';
import { TRANSPLANT_PHASES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSession';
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
} from '../../../../fixtures/layoutInteractionFixtures';
import { buildPlantListItem } from '../../../../fixtures/plants/buildPlantListItem';
import {
  buildTransplantSession,
  TRANSPLANT_STAGES
} from '../../../../fixtures/transplantStageFixtures';

const bed = { kind: ITEM_KINDS.bed, id: 'bed-1' } as const;
const greenhouse = { kind: ITEM_KINDS.greenhouse, id: 'house-1' } as const;
const plant = buildPlantListItem();
const selectedCropIds = new Set(['crop-1']);
const visible = { isPlanVisible: true, isPatternBarVisible: true };

const GENERAL = [SCOPES.modes, SCOPES.viewport, SCOPES.save, SCOPES.escape];
const AT_REST = [...GENERAL, SCOPES.history, SCOPES.panels];
const READING = [...GENERAL, SCOPES.panels, SCOPES.addMenu];
const POSITIONING = [...AT_REST, SCOPES.addMenu, SCOPES.snaps];
const SOWING_GESTURE = [...GENERAL, SCOPES.tools];
const SOWING = [...AT_REST, SCOPES.tools];
const DRAWING_TRANSPLANT = [SCOPES.viewport, SCOPES.escape];
const PLACING_TRANSPLANT = [...DRAWING_TRANSPLANT, SCOPES.panels];

type Row = readonly [string, LayoutInteractionState, readonly ShortcutScope[]];

const STATES: readonly Row[] = [
  ['reading', buildReadState(), READING],
  [
    'reading a bed',
    buildReadState({ item: bed }),
    [...READING, SCOPES.readBed]
  ],
  ['reading a greenhouse', buildReadState({ item: greenhouse }), READING],
  ['positioning', buildPositionState(), POSITIONING],
  [
    'positioning a bed',
    buildPositionState({ item: bed }),
    [...POSITIONING, SCOPES.positionBed]
  ],
  [
    'positioning a greenhouse',
    buildPositionState({ item: greenhouse }),
    [...POSITIONING, SCOPES.positionGreenhouse]
  ],
  ['dragging an item', buildItemDragState(), GENERAL],
  ['rotating a bed', buildBedRotationState(), GENERAL],
  ['selecting', buildSelectState(), [...SOWING, SCOPES.select]],
  [
    'selecting with crops',
    buildSelectState({ selectedCropIds }),
    [...SOWING, SCOPES.select, SCOPES.selectedCrops]
  ],
  ['drawing a marquee', buildMarqueeState(), SOWING_GESTURE],
  [
    'dragging selected crops',
    buildGroupDragState({ selectedCropIds }),
    SOWING_GESTURE
  ],
  [
    'brushing without a plant',
    buildBrushState(),
    [...SOWING, SCOPES.brushPatterns]
  ],
  [
    'brushing with a plant',
    buildBrushState({ plant }),
    [...SOWING, SCOPES.brushPatterns]
  ],
  [
    'brushing with selected crops',
    buildBrushState({ plant, selectedCropIds }),
    [...SOWING, SCOPES.brushPatterns, SCOPES.brushCrops]
  ],
  ['drawing a stroke', buildStrokeState({ selectedCropIds }), SOWING_GESTURE],
  ['dragging from the catalog', buildCatalogDragState(), []],
  ['placing marked crops', buildUnplacedStrokeState(), SOWING_GESTURE],
  ['choosing a transplant', buildTransplantState(), []],
  [
    'placing a transplant',
    buildTransplantState({ stage: TRANSPLANT_STAGES.placing() }),
    [...PLACING_TRANSPLANT, SCOPES.brushPatterns]
  ],
  [
    'drawing a transplant',
    buildTransplantState({ stage: TRANSPLANT_STAGES.drawing() }),
    [...DRAWING_TRANSPLANT, SCOPES.brushPatterns]
  ],
  [
    'asking about the crops left of a transplant',
    buildTransplantState({ stage: TRANSPLANT_STAGES.resolvingPending() }),
    []
  ],
  [
    'submitting a transplant from the plan',
    buildTransplantState({ stage: TRANSPLANT_STAGES.submitting() }),
    PLACING_TRANSPLANT
  ],
  [
    'submitting a transplant from the dialog',
    buildTransplantState({
      stage: TRANSPLANT_STAGES.submitting(
        TRANSPLANT_PHASES.choosing,
        buildTransplantSession()
      )
    }),
    [SCOPES.escape]
  ],
  [
    'showing the transplant result',
    buildTransplantState({ stage: TRANSPLANT_STAGES.done() }),
    []
  ]
];

const COMBOS = LAYOUT_SHORTCUTS.flatMap(({ combos }) => combos).map(
  ({ key, mod = false, shift = false }) => ({
    key,
    ctrlKey: mod,
    metaKey: false,
    altKey: false,
    shiftKey: shift
  })
);

const BROWSER_PRESSES = ['r', 'f', '1', '+', '-', '0'].flatMap((key) =>
  [true, false].map((ctrlKey) => ({
    key,
    ctrlKey,
    metaKey: !ctrlKey,
    altKey: false,
    shiftKey: false
  }))
);

describe.each(STATES)('active scopes while %s', (_name, state, expected) => {
  const scopes = scopesFor(state, visible);

  it('activates only its scopes', () => {
    expect(new Set(scopes)).toEqual(new Set(expected));
  });

  it('never mixes the snap keys with the brush patterns', () => {
    expect(
      scopes.includes(SCOPES.snaps) && scopes.includes(SCOPES.brushPatterns)
    ).toBe(false);
  });

  it('gives every key press at most one shortcut', () => {
    const active = LAYOUT_SHORTCUTS.filter((shortcut) =>
      shortcut.scopes.some((scope) => scopes.includes(scope))
    );
    COMBOS.forEach((press) => {
      const matches = active.filter(
        (shortcut) =>
          resolveShortcut(press, shortcut.scopes)?.id === shortcut.id
      );
      expect(matches.length).toBeLessThanOrEqual(1);
    });
  });

  it('leaves the browser its own shortcuts', () => {
    BROWSER_PRESSES.forEach((press) =>
      expect(resolveShortcut(press, scopes)).toBeNull()
    );
  });

  it('activates nothing in another tab', () => {
    expect(scopesFor(state, { ...visible, isPlanVisible: false })).toEqual([]);
  });
});

it('needs the visible bar to change the brush pattern', () => {
  const scopes = scopesFor(buildBrushState({ plant }), {
    ...visible,
    isPatternBarVisible: false
  });

  expect(new Set(scopes)).toEqual(new Set(SOWING));
});

it('needs the visible bar to change the pattern of a transplant', () => {
  const placing = buildTransplantState({ stage: TRANSPLANT_STAGES.placing() });

  const scopes = scopesFor(placing, { ...visible, isPatternBarVisible: false });

  expect(new Set(scopes)).toEqual(new Set(PLACING_TRANSPLANT));
});
