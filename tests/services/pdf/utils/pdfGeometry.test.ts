import {
  A4_LONG_SIDE_MM,
  A4_SHORT_SIDE_MM,
  PAGE_MARGIN_MM,
  getContentArea,
  getPageSize
} from '../../../../src/services/pdf/utils/pdfGeometry';

describe('pdfGeometry', () => {
  describe('getPageSize', () => {
    it('returns A4 portrait dimensions', () => {
      const size = getPageSize('portrait');

      expect(size).toEqual({
        widthMm: A4_SHORT_SIDE_MM,
        heightMm: A4_LONG_SIDE_MM
      });
    });

    it('returns A4 landscape dimensions with swapped sides', () => {
      const size = getPageSize('landscape');

      expect(size).toEqual({
        widthMm: A4_LONG_SIDE_MM,
        heightMm: A4_SHORT_SIDE_MM
      });
    });
  });

  describe('getContentArea', () => {
    it('insets the page by the safety margin on every side', () => {
      const area = getContentArea('portrait');

      expect(area).toEqual({
        xMm: PAGE_MARGIN_MM,
        yMm: PAGE_MARGIN_MM,
        widthMm: A4_SHORT_SIDE_MM - PAGE_MARGIN_MM * 2,
        heightMm: A4_LONG_SIDE_MM - PAGE_MARGIN_MM * 2
      });
    });

    it('keeps the safety margin above the required minimum of 12 mm', () => {
      expect(PAGE_MARGIN_MM).toBeGreaterThanOrEqual(12);
    });
  });
});
