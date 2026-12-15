import { describe, expect, it } from 'vitest';

import { formatWeatherCode } from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherWmoCodes';

describe('weatherWmoCodes', () => {
  it.each([
    [0, 'Cielo despejado'],
    [61, 'Lluvia débil'],
    [95, 'Tormenta']
  ])(
    'translates recognized WMO code %i to localized label %s',
    (code, expectedLabel) => {
      const result = formatWeatherCode(code);

      expect(result).toBe(expectedLabel);
    }
  );

  it('falls back to raw number as string for unknown code', () => {
    const result = formatWeatherCode(89);

    expect(result).toBe('89');
  });

  it('returns null when code is undefined', () => {
    const result = formatWeatherCode(undefined);

    expect(result).toBeNull();
  });
});
