import { describe, expect, it } from 'vitest';

import {
  formatMinMaxMean,
  formatScalar,
  formatVpd
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherVariableFormat';

describe('weatherVariableFormat scalar formatters', () => {
  describe('formatScalar', () => {
    it('formats a positive number with unit', () => {
      const result = formatScalar(2.8, 'mm');

      expect(result).toBe('2,8 mm');
    });

    it('formats zero with unit and does not treat it as absent', () => {
      const result = formatScalar(0, 'mm');

      expect(result).toBe('0 mm');
    });

    it('returns null when value is undefined', () => {
      const result = formatScalar(undefined, 'mm');

      expect(result).toBeNull();
    });

    it('formats without trailing space when unit is empty', () => {
      const result = formatScalar(12, '');

      expect(result).toBe('12');
    });
  });

  describe('formatVpd', () => {
    it('formats vpd max value with unit', () => {
      const result = formatVpd({ max: 1.15 }, 'kPa');

      expect(result).toBe('1,2 kPa');
    });

    it('formats zero max value', () => {
      const result = formatVpd({ max: 0 }, 'kPa');

      expect(result).toBe('0 kPa');
    });

    it('returns null when vpd object is undefined', () => {
      const result = formatVpd(undefined, 'kPa');

      expect(result).toBeNull();
    });
  });

  describe('formatMinMaxMean', () => {
    it('formats complete min, max and mean with unit', () => {
      const result = formatMinMaxMean({ min: 45, max: 82, mean: 63.5 }, '%');

      expect(result).toBe('45–82 % (media 63,5 %)');
    });

    it('formats only mean when min and max are absent', () => {
      const result = formatMinMaxMean({ mean: 63.5 }, '%');

      expect(result).toBe('63,5 %');
    });

    it('formats min and max range when mean is absent', () => {
      const result = formatMinMaxMean({ min: 45, max: 82 }, '%');

      expect(result).toBe('45–82 %');
    });

    it('returns null when object is undefined', () => {
      const result = formatMinMaxMean(undefined, '%');

      expect(result).toBeNull();
    });

    it('returns null when all fields are undefined', () => {
      const result = formatMinMaxMean({}, '%');

      expect(result).toBeNull();
    });
  });
});
