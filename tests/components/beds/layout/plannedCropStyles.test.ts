import { afterEach, describe, expect, it } from 'vitest';

import {
  clearPlanStyles,
  property,
  readPlanStyles,
  styleOf
} from '../../../test-utils/planStyles';

const STYLES = readPlanStyles([
  'plannedCropNode.css',
  'holeMarkNode.css',
  'locationPlacementLayer.css',
  'locationCropsLayer.css'
]);

const LOAD_ORDERS = [
  ['first', STYLES],
  ['last', [...STYLES].reverse()]
] as const;

const PLACEMENT = 'location-placement-layer';
const PLANNED = 'planned-crop-node';

describe.each(LOAD_ORDERS)(
  'styles of a planned crop when they load %s',
  (_order, styles) => {
    afterEach(clearPlanStyles);

    it('keeps the background of a planted hole under the number', () => {
      const style = styleOf(
        styles,
        ['hole-mark-node', PLANNED],
        'hole-mark-node__circle'
      );

      expect(property(style, 'fill')).toBe('var(--color-plan-bed-bg)');
      expect(property(style, 'stroke')).toBe('var(--color-info-border)');
      expect(property(style, 'stroke-dasharray')).toBe('0.1 3.2');
    });

    it('gives the selection colors to a selected hole', () => {
      const style = styleOf(
        styles,
        ['hole-mark-node', 'hole-mark-node--selected', PLANNED],
        'hole-mark-node__circle'
      );

      expect(property(style, 'fill')).toBe('var(--color-primary)');
      expect(property(style, 'stroke')).toBe('var(--color-focus)');
      expect(property(style, 'stroke-dasharray')).toBe('none');
    });

    it('leaves a loose planned plant without a background', () => {
      const style = styleOf(
        styles,
        [`${PLACEMENT}__node`, PLANNED],
        `${PLACEMENT}__radius`
      );

      expect(property(style, 'fill-opacity')).toBe('0');
      expect(property(style, 'stroke')).toBe('var(--color-info-border)');
    });

    it.each([
      ['selected', 'var(--color-focus)'],
      ['group', 'var(--color-primary)'],
      ['conflict', 'var(--color-error-border)'],
      ['conflict-peer', 'var(--color-error-border)']
    ])(
      'gives the color of the state %s to the border and the ring',
      (state, color) => {
        const planned = [
          `${PLACEMENT}__node`,
          `${PLACEMENT}__node--${state}`,
          PLANNED
        ];
        const harvested = [
          `${PLACEMENT}__node`,
          `${PLACEMENT}__node--${state}`,
          `${PLACEMENT}__node--harvested`
        ];

        const strokes = [
          styleOf(styles, planned, `${PLACEMENT}__radius`),
          styleOf(styles, planned, `${PLANNED}__mark`),
          styleOf(styles, harvested, `${PLACEMENT}__radius`),
          styleOf(styles, harvested, `${PLACEMENT}__harvested-mark`)
        ].map((style) => property(style, 'stroke'));

        expect(strokes).toEqual([color, color, color, color]);
      }
    );
  }
);
