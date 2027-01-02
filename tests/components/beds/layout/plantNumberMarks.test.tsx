import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import LocationCropsLayer from '../../../../src/components/beds/layout/LocationCropsLayer';
import LocationPlacementLayer from '../../../../src/components/beds/layout/LocationPlacementLayer';
import type { ResolvedBed } from '../../../../src/components/beds/layout/utils/layoutTypes';
import type { PlantMarks } from '../../../../src/components/beds/layout/utils/plantMarks';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import '../../../../src/i18n/messages/beds';
import '../../../../src/i18n/messages/seeds';
import { buildResolvedBed } from '../../../fixtures/pdf/buildBedPdfExport';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const NUMBER = '.plant-number-node__number';
const DIMMED = '.plant-number-node--dimmed';
const HIGHLIGHTED = '.plant-number-node--highlighted';
const CLOSE_PX_PER_CM = 10;
const FAR_PX_PER_CM = 0.3;

const garlic = buildCropPlacementItem({ id: 'a', plantId: 'garlic' });
const tomato = buildCropPlacementItem({ id: 'b', plantId: 'tomato' });
const numbers = new Map([
  ['garlic', 6],
  ['tomato', 12]
]);

interface Scene {
  readonly bed?: Partial<ResolvedBed>;
  readonly crops?: readonly CropPlacementItem[];
  readonly marks?: PlantMarks;
  readonly pxPerCm?: number;
}

const LAYERS = {
  viewing: ({ bed, crops = [garlic, tomato], marks, pxPerCm }: Scene) => (
    <LocationCropsLayer
      beds={[buildResolvedBed(bed)]}
      cropsByBed={new Map([['bed-1', crops]])}
      pxPerCm={pxPerCm ?? CLOSE_PX_PER_CM}
      plantMarks={marks ?? { numbers, highlight: null }}
    />
  ),
  planting: ({ bed, crops = [garlic, tomato], marks, pxPerCm }: Scene) => (
    <LocationPlacementLayer
      beds={[buildResolvedBed(bed)]}
      cropsByBed={new Map([['bed-1', crops]])}
      pxPerCm={pxPerCm ?? CLOSE_PX_PER_CM}
      plantMarks={marks ?? { numbers, highlight: null }}
      selectedCropId={null}
      preview={null}
      onSelectCrop={vi.fn()}
      onCropPointerDown={vi.fn()}
    />
  )
};

describe.each(['viewing', 'planting'] as const)(
  'numbers of the plants while %s',
  (layer) => {
    function renderScene(scene: Scene = {}) {
      return render(<svg>{LAYERS[layer](scene)}</svg>).container;
    }

    it('draws the number of each plant and keeps its name for screen readers', () => {
      const container = renderScene();

      const drawn = [...container.querySelectorAll(NUMBER)];
      expect(drawn.map(({ textContent }) => textContent)).toEqual(['6', '12']);
      expect(drawn[0]).toHaveAttribute('aria-hidden', 'true');
      expect(screen.getAllByRole('button', { name: /^Tomate/ })).toHaveLength(
        2
      );
    });

    it.each([90, 180])(
      'keeps the numbers upright in a bed turned %i°',
      (rotation) => {
        const container = renderScene({ bed: { rotation } });

        expect(container.querySelector(NUMBER)).toHaveAttribute(
          'transform',
          `rotate(${-rotation})`
        );
      }
    );

    it('draws the usual mark when the number does not fit', () => {
      const container = renderScene({ pxPerCm: FAR_PX_PER_CM });

      expect(container.querySelector(NUMBER)).toBeNull();
      expect(container.querySelector('[class$="__center"]')).not.toBeNull();
    });

    it.each([10, 2])(
      'draws every number with the same size on screen at %i px per cm',
      (pxPerCm) => {
        const container = renderScene({
          pxPerCm,
          crops: [
            { ...garlic, vitalRadius: 8 },
            { ...tomato, vitalRadius: 50 }
          ]
        });

        const sizesPx = [...container.querySelectorAll(`${NUMBER} text`)].map(
          (text) => Number(text.getAttribute('font-size')) * pxPerCm
        );
        expect(sizesPx).toEqual([13, 13]);
      }
    );

    it('strikes the number of a dead plant', () => {
      const container = renderScene({
        crops: [{ ...garlic, growthStatus: 'dead' }]
      });

      expect(
        container.querySelector('.plant-number-node__strike')
      ).not.toBeNull();
    });

    it('highlights the circles of one plant and dims the rest of its bed', () => {
      const container = renderScene({
        marks: { numbers, highlight: { bedId: 'bed-1', plantId: 'garlic' } }
      });

      expect(container.querySelector(HIGHLIGHTED)).toHaveTextContent('6');
      expect(container.querySelector(DIMMED)).toHaveTextContent('12');
    });

    it('leaves the other beds as they are when a plant is highlighted', () => {
      const container = renderScene({
        marks: { numbers, highlight: { bedId: 'bed-2', plantId: 'garlic' } }
      });

      expect(container.querySelector(HIGHLIGHTED)).toBeNull();
      expect(container.querySelector(DIMMED)).toBeNull();
    });

    it('shows the plant and its seeds in the hole of a seedbed', () => {
      const container = renderScene({
        bed: { bedType: 'seedbed' },
        crops: [
          { ...garlic, holeId: 'hole-1' },
          { ...garlic, id: 'c', holeId: 'hole-1' }
        ]
      });

      expect(container.querySelector(NUMBER)).toHaveTextContent('6');
      expect(
        container.querySelector('.hole-mark-node__count')
      ).toHaveTextContent('×2');
    });
  }
);
