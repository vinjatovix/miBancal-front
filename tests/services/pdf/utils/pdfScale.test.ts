import {
  fitRoundScale,
  roundDenominator
} from '../../../../src/services/pdf/utils/pdfScale';

const AREA = { xMm: 10, yMm: 20, widthMm: 100, heightMm: 80 };

describe('round scale', () => {
  it.each([
    { width: 10, height: 8, denominator: 1 },
    { width: 100, height: 80, denominator: 10 },
    { width: 100.1, height: 80, denominator: 20 },
    { width: 240, height: 10, denominator: 25 },
    { width: 300, height: 120, denominator: 50 },
    { width: 10, height: 1700, denominator: 250 },
    { width: 9000, height: 900, denominator: 1000 }
  ])(
    'draws $width by $height centimetres at 1:$denominator',
    ({ width, height, denominator }) => {
      expect(roundDenominator(width, height, AREA)).toBe(denominator);
    }
  );

  it('makes 300 centimetres measure 6 on paper at 1:50, centred and from the top', () => {
    const box = fitRoundScale(300, 120, AREA);

    expect(box.denominator).toBe(50);
    expect(box.widthMm).toBeCloseTo(60, 9);
    expect(box.offsetXMm).toBeCloseTo(30, 9);
    expect(box.offsetYMm).toBe(20);
  });
});
