import { describe, expect, it } from 'vitest';

import type { MeanTemperatureBand } from '../../../src/types/Anomaly/Anomaly';
import { formatMeanTemperature } from '../../../src/shared/utils/formatMeanTemperature';

describe('formatMeanTemperature', () => {
  it.each([
    [{ min: 12.8 }, 'media ≥ 12,8 °C'],
    [{ min: 0 }, 'media ≥ 0 °C'],
    [{ min: -5 }, 'media ≥ -5 °C']
  ])(
    'formats single min bound %j as %s',
    (band: MeanTemperatureBand, expected: string) => {
      const formatted = formatMeanTemperature(band);

      expect(formatted).toBe(expected);
    }
  );

  it.each([
    [{ max: 20 }, 'media ≤ 20 °C'],
    [{ max: 0 }, 'media ≤ 0 °C'],
    [{ max: 35.5 }, 'media ≤ 35,5 °C']
  ])(
    'formats single max bound %j as %s',
    (band: MeanTemperatureBand, expected: string) => {
      const formatted = formatMeanTemperature(band);

      expect(formatted).toBe(expected);
    }
  );

  it.each([
    [{ min: 10, max: 30 }, 'entre 10 y 30 °C'],
    [{ min: 12.5, max: 24.8 }, 'entre 12,5 y 24,8 °C'],
    [{ min: -2, max: 15 }, 'entre -2 y 15 °C']
  ])(
    'formats both bounds %j as %s',
    (band: MeanTemperatureBand, expected: string) => {
      const formatted = formatMeanTemperature(band);

      expect(formatted).toBe(expected);
    }
  );

  it.each([
    [undefined, ''],
    [null, ''],
    [{}, '']
  ])(
    'returns empty string for missing or empty band %j',
    (band, expected: string) => {
      const formatted = formatMeanTemperature(
        band as MeanTemperatureBand | undefined
      );

      expect(formatted).toBe(expected);
    }
  );
});
