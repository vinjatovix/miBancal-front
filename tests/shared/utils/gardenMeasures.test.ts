import {
  bedArea,
  measureGarden
} from '../../../src/shared/utils/gardenMeasures';
import {
  formatMeters,
  formatSquareMeters
} from '../../../src/shared/utils/formatMeasures';
import { buildCircleShape } from '../../fixtures/beds/buildBedShape';
import {
  buildResolvedBed,
  buildResolvedGreenhouse
} from '../../fixtures/pdf/buildBedPdfExport';

describe('garden measures', () => {
  it('measures a round bed by its circle', () => {
    const bed = buildResolvedBed({
      width: 200,
      height: 200,
      shape: buildCircleShape()
    });

    expect(bedArea(bed)).toBeCloseTo(Math.PI * 100 ** 2, 6);
  });

  it('keeps the area of a turned bed and widens what it occupies', () => {
    const measures = measureGarden(
      [buildResolvedBed({ width: 200, height: 100, rotation: 45 })],
      []
    );

    expect(measures?.cultivatedCm2).toBeCloseTo(20_000, 6);
    expect(measures?.widthCm).toBeCloseTo(300 / Math.SQRT2, 6);
    expect(measures?.occupiedCm2).toBeCloseTo(45_000, 6);
  });

  it('counts greenhouses only in the occupied rectangle', () => {
    const measures = measureGarden(
      [buildResolvedBed()],
      [buildResolvedGreenhouse()]
    );

    expect(measures).toMatchObject({
      cultivatedCm2: 80_000,
      occupiedCm2: 200_000
    });
  });

  it('has nothing to measure when nothing is placed', () => {
    expect(measureGarden([], [])).toBeNull();
  });

  it('writes metres and square metres with two decimals', () => {
    expect(formatMeters(1030)).toBe('10,30 m');
    expect(formatSquareMeters(17_500)).toBe('1,75 m²');
  });
});
