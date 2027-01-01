import { afterEach, describe, expect, it } from 'vitest';

import {
  clearPlanStyles,
  property,
  readPlanStyles,
  styleOf
} from '../../../test-utils/planStyles';

const STYLES = readPlanStyles([
  'layoutGreenhouseLayer.css',
  'locationLayoutCanvas.css',
  'locationPlacementLayer.css',
  'locationCropsLayer.css',
  'plannedCropNode.css'
]);

const BED = 'location-layout-canvas__bed';
const GREENHOUSE = 'layout-greenhouse';

describe('colors of the plan', () => {
  afterEach(clearPlanStyles);

  it.each([
    ['normal', [], 'var(--color-plan-bed-bg)', 'var(--color-primary)'],
    [
      'selected',
      [`${BED}--selected`],
      'var(--color-plan-bed-selected-bg)',
      'var(--color-primary)'
    ],
    [
      'conflicting',
      [`${BED}--overlapping`],
      'var(--color-plan-bed-conflict-bg)',
      'var(--color-error)'
    ],
    [
      'selected and conflicting',
      [`${BED}--selected`, `${BED}--overlapping`],
      'var(--color-plan-bed-conflict-bg)',
      'var(--color-error)'
    ]
  ])('paints a %s bed', (_state, stateClasses, fill, stroke) => {
    const style = styleOf(
      STYLES,
      [BED, ...stateClasses],
      'location-layout-canvas__rect'
    );

    expect(property(style, 'fill')).toBe(fill);
    expect(property(style, 'stroke')).toBe(stroke);
  });

  it.each([
    ['normal', [], 'var(--color-plan-greenhouse-bg)', '1'],
    [
      'conflicting',
      [`${GREENHOUSE}--conflict`],
      'var(--color-error-bg)',
      '0.35'
    ]
  ])(
    'paints the background of a %s greenhouse',
    (_state, stateClasses, fill, opacity) => {
      const style = styleOf(
        STYLES,
        [GREENHOUSE, ...stateClasses],
        `${GREENHOUSE}__interior`
      );

      expect(property(style, 'fill')).toBe(fill);
      expect(property(style, 'fill-opacity')).toBe(opacity);
    }
  );

  it.each([
    ['normal', [], 'var(--color-plan-greenhouse-wall)'],
    ['selected', [`${GREENHOUSE}--selected`], 'var(--color-focus)'],
    ['conflicting', [`${GREENHOUSE}--conflict`], 'var(--color-error)']
  ])('paints the wall of a %s greenhouse', (_state, stateClasses, stroke) => {
    const style = styleOf(
      STYLES,
      [GREENHOUSE, ...stateClasses],
      `${GREENHOUSE}__wall`
    );

    expect(property(style, 'stroke')).toBe(stroke);
  });

  it('paints the greenhouse name outside its button too', () => {
    const style = styleOf(STYLES, [], `${GREENHOUSE}__name`);

    expect(property(style, 'fill')).toBe('var(--color-plan-on-greenhouse)');
  });

  it.each([
    'location-placement-layer__harvested-mark',
    'location-crops-layer__harvested-mark',
    'planned-crop-node__mark'
  ])('fills the hollow center %s with the bed color', (markClass) => {
    const style = styleOf(STYLES, [], markClass);

    expect(property(style, 'fill')).toBe('var(--color-plan-bed-bg)');
  });

  it.each(['location-placement-layer__radius', 'location-crops-layer__radius'])(
    'outlines the space of a plant in %s with the guide color',
    (radius) => {
      const style = styleOf(STYLES, [], radius);

      expect(property(style, 'stroke')).toBe('var(--color-plan-guide)');
    }
  );
});
