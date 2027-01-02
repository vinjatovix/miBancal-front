import {
  createOverviewMapper,
  placeOverviewLabels
} from '../../../../src/services/pdf/utils/overviewLabels';
import { letterAt } from '../../../../src/services/pdf/utils/labelPlacement';
import { fitRoundScale } from '../../../../src/services/pdf/utils/pdfScale';
import { buildCircleShape } from '../../../fixtures/beds/buildBedShape';
import {
  buildOverviewData,
  buildResolvedBed,
  buildResolvedGreenhouse
} from '../../../fixtures/pdf/buildBedPdfExport';
import { createPdfDocMock } from '../pdfDocMock';

const AREA = { xMm: 12, yMm: 40, widthMm: 180, heightMm: 120 };

function place(params: Parameters<typeof buildOverviewData>[0]) {
  const data = buildOverviewData(params);
  const box = fitRoundScale(
    data.measures.widthCm,
    data.measures.heightCm,
    AREA
  );
  return placeOverviewLabels(
    createPdfDocMock().doc,
    data,
    createOverviewMapper(data.measures, box),
    AREA
  );
}

describe('letterAt', () => {
  it.each([
    [0, 'A'],
    [25, 'Z'],
    [26, 'AA'],
    [27, 'AB'],
    [52, 'BA'],
    [702, 'AAA']
  ])('names position %i as %s', (index, letter) => {
    expect(letterAt(index)).toBe(letter);
  });
});

describe('placeOverviewLabels', () => {
  it('moves beside the bed a letter that does not fit in it', () => {
    const { letters } = place({
      placedBeds: [
        buildResolvedBed({ width: 1000, height: 300 }),
        buildResolvedBed({
          id: 'tiny',
          name: 'Maceta',
          width: 12,
          height: 12,
          position: { x: 500, y: 400 }
        })
      ]
    });

    expect(letters).toHaveLength(1);
    expect(letters[0].leaderTo).not.toBeNull();
    expect(letters[0].center).not.toEqual(letters[0].leaderTo);
  });

  it('keeps the letters of touching beds apart', () => {
    const pots = Array.from({ length: 36 }, (_, index) =>
      buildResolvedBed({
        id: `pot-${index}`,
        name: `Maceta grande ${index}`,
        width: 40,
        height: 40,
        shape: buildCircleShape(),
        position: { x: (index % 6) * 42, y: Math.floor(index / 6) * 42 }
      })
    );
    const { letters } = place({
      placedBeds: [
        ...pots,
        buildResolvedBed({ width: 1200, position: { x: 0, y: 500 } })
      ]
    });

    expect(letters).toHaveLength(36);
    const gaps = letters.flatMap((one, index) =>
      letters
        .slice(index + 1)
        .map((other) =>
          Math.hypot(
            one.center.x - other.center.x,
            one.center.y - other.center.y
          )
        )
    );
    expect(Math.min(...gaps)).toBeGreaterThan(3);
  });

  it('lists a greenhouse whose name has no free place', () => {
    const { names, letters } = place({
      placedBeds: [buildResolvedBed({ width: 1000, height: 600 })],
      placedGreenhouses: [
        buildResolvedGreenhouse({
          name: 'Invernadero de las macetas grandes',
          width: 1000,
          height: 600,
          position: { x: 0, y: 0 }
        })
      ]
    });

    expect(names.map(({ item }) => item.name)).toEqual(['Bancal Sur']);
    expect(letters.map(({ item }) => item.name)).toEqual([
      'Invernadero de las macetas grandes'
    ]);
  });
});
