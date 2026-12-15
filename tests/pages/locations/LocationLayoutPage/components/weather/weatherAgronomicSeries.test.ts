import { describe, expect, it } from 'vitest';

import {
  agronomicToY,
  buildAgronomicScale,
  buildLinePath,
  extractAgronomicPoints
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherAgronomicSeries';
import { getWeatherVariableMeta } from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherVariables';
import {
  buildAgronomicForecastDay,
  buildForecastDay
} from '../../../../../fixtures/weather/buildWeather';

describe('extractAgronomicPoints', () => {
  it('extracts daily values for days with data and omits days without it', () => {
    const days = [
      buildAgronomicForecastDay({ date: '2026-11-20', et0: 2 }),
      buildForecastDay({ date: '2026-11-21' }),
      buildAgronomicForecastDay({ date: '2026-11-22', et0: 3 })
    ];
    const meta = getWeatherVariableMeta('et0');

    const result = extractAgronomicPoints(days, meta);

    expect(result).toEqual([
      { index: 0, value: 2 },
      { index: 2, value: 3 }
    ]);
  });
});

describe('buildAgronomicScale', () => {
  it('returns default unit scale when values array is empty', () => {
    const result = buildAgronomicScale([]);

    expect(result).toEqual({ min: 0, span: 1 });
  });

  it('falls back to unit span when all values are equal to prevent division by zero', () => {
    const result = buildAgronomicScale([15, 15, 15]);

    expect(result).toEqual({ min: 15, span: 1 });
  });

  it('calculates min and positive span for distinct values', () => {
    const result = buildAgronomicScale([2, 5, 10]);

    expect(result).toEqual({ min: 2, span: 8 });
  });
});

describe('buildLinePath', () => {
  it('returns empty string when points array is empty', () => {
    const result = buildLinePath([]);

    expect(result).toBe('');
  });

  it('constructs SVG path commands connecting points sequentially', () => {
    const points = [
      { x: 10, y: 20 },
      { x: 30, y: 40 },
      { x: 50, y: 15 }
    ];

    const result = buildLinePath(points);

    expect(result).toBe('M 10 20 L 30 40 L 50 15');
  });
});

describe('agronomicToY', () => {
  it('inverts coordinate so maximum value maps to marginTop', () => {
    const scale = { min: 0, span: 100 };

    const result = agronomicToY(100, scale, 130, 28);

    expect(result).toBe(28);
  });

  it('inverts coordinate so minimum value maps to bottom', () => {
    const scale = { min: 0, span: 100 };

    const result = agronomicToY(0, scale, 130, 28);

    expect(result).toBe(158);
  });
});
