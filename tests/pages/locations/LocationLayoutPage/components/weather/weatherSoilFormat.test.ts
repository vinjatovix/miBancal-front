import { describe, expect, it } from 'vitest';

import {
  formatSoilLayer,
  formatSoilLayers
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherVariableFormat';
import type { WeatherSoilLayers } from '../../../../../../src/types/Weather/Weather';

describe('weatherSoilFormat', () => {
  it('formats point depth layer when fromCm equals toCm', () => {
    const result = formatSoilLayer({ fromCm: 6, toCm: 6, mean: 13.8 }, '°C');

    expect(result).toBe('6 cm: 13,8 °C');
  });

  it('formats band depth layer when fromCm differs from toCm', () => {
    const result = formatSoilLayer(
      { fromCm: 7, toCm: 28, mean: 0.28 },
      'm³/m³'
    );

    expect(result).toBe('7–28 cm: 0,3 m³/m³');
  });

  it('formats all soil layers preserving surface to deep order', () => {
    const layers: WeatherSoilLayers = [
      { fromCm: 0, toCm: 0, mean: 15.1 },
      { fromCm: 6, toCm: 6, mean: 14.2 },
      { fromCm: 18, toCm: 18, mean: 12.9 }
    ];

    const result = formatSoilLayers(layers, '°C');

    expect(result).toEqual([
      '0 cm: 15,1 °C',
      '6 cm: 14,2 °C',
      '18 cm: 12,9 °C'
    ]);
  });

  it('returns null when soil layers array is undefined', () => {
    const result = formatSoilLayers(undefined, '°C');

    expect(result).toBeNull();
  });

  it('returns null when soil layers array is empty', () => {
    const result = formatSoilLayers([], '°C');

    expect(result).toBeNull();
  });
});
