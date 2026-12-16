import { describe, expect, it, vi } from 'vitest';

import type { BedAction } from '../../../../../src/components/beds/layout/bedActionItems';
import { selectionMenu } from '../../../../../src/components/beds/layout/utils/layoutSelectionMenu';
import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { buildRectangleShape } from '../../../../fixtures/beds/buildBedShape';

const BED: ResolvedBed = {
  id: 'bed-1',
  name: 'Tomates',
  width: 100,
  height: 50,
  shape: buildRectangleShape(),
  position: { x: 10, y: 20 },
  rotation: 0
};

const GREENHOUSE: ResolvedGreenhouse = {
  id: 'gh-1',
  name: 'Norte',
  width: 600,
  height: 300,
  position: { x: 0, y: 0 },
  rotation: 0
};

const GREENHOUSE_ACTIONS: readonly BedAction[] = [
  { key: 'rotate', label: 'Girar', icon: null, onSelect: vi.fn() }
];

function bedHandlers() {
  return {
    onRotate: vi.fn(),
    onUnplace: vi.fn(),
    onViewAnomalies: vi.fn()
  };
}

describe('selectionMenu', () => {
  it('builds the greenhouse menu with its own actions and trigger label', () => {
    const menu = selectionMenu({
      selectedGreenhouse: GREENHOUSE,
      interactive: true,
      showBedActions: false,
      bedHandlers: bedHandlers(),
      greenhouseActions: GREENHOUSE_ACTIONS
    });

    expect(menu).toMatchObject({
      key: 'gh-1',
      itemName: 'Norte',
      actions: GREENHOUSE_ACTIONS,
      triggerLabel: 'Acciones de Norte'
    });
  });

  it.each([
    ['the layout is not interactive', { interactive: false }],
    ['there are no greenhouse actions', { greenhouseActions: undefined }]
  ])('offers no greenhouse menu when %s', (_label, override) => {
    const menu = selectionMenu({
      selectedGreenhouse: GREENHOUSE,
      interactive: true,
      showBedActions: false,
      bedHandlers: bedHandlers(),
      greenhouseActions: GREENHOUSE_ACTIONS,
      ...override
    });

    expect(menu).toBeNull();
  });

  it('offers no menu when nothing is selected', () => {
    const menu = selectionMenu({
      interactive: true,
      showBedActions: true,
      bedHandlers: bedHandlers(),
      greenhouseActions: GREENHOUSE_ACTIONS
    });

    expect(menu).toBeNull();
  });

  it('prefers the selected bed over a selected greenhouse', () => {
    const menu = selectionMenu({
      selectedBed: BED,
      selectedGreenhouse: GREENHOUSE,
      interactive: true,
      showBedActions: true,
      bedHandlers: bedHandlers(),
      greenhouseActions: GREENHOUSE_ACTIONS
    });

    expect(menu?.key).toBe('bed-1');
    expect(menu?.triggerLabel).toBeUndefined();
  });

  it('keeps only the anomalies action of a bed when the layout is not interactive', () => {
    const menu = selectionMenu({
      selectedBed: BED,
      interactive: false,
      showBedActions: true,
      bedHandlers: bedHandlers()
    });

    expect(menu?.actions.map((action) => action.key)).toEqual(['anomalies']);
  });
});
