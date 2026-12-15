import { describe, expect, it } from 'vitest';

import {
  formatMoon,
  formatPhotoperiod,
  formatWind
} from '../../../../../../src/pages/locations/LocationLayoutPage/components/weather/weatherVariableFormat';

describe('weatherCompositeFormat', () => {
  describe('formatPhotoperiod', () => {
    it('formats daylight hours and localized wall-clock sunrise/sunset', () => {
      const result = formatPhotoperiod({
        daylightSeconds: 36000,
        sunrise: '2026-11-20T07:45',
        sunset: '2026-11-20T17:45'
      });

      expect(result).toEqual({
        daylight: '10 h de luz',
        sunTimes: 'Orto: 07:45 · Ocaso: 17:45'
      });
    });

    it('returns null when photoperiod is undefined', () => {
      const result = formatPhotoperiod(undefined);

      expect(result).toBeNull();
    });

    it('formats with only daylight hours when sunrise and sunset are absent', () => {
      const result = formatPhotoperiod({ daylightSeconds: 28800 });

      expect(result).toEqual({
        daylight: '8 h de luz',
        sunTimes: undefined
      });
    });
  });

  describe('formatWind', () => {
    it('formats wind speed and maximum gusts', () => {
      const result = formatWind({ speedMax: 18.5, gustsMax: 32.1 }, 'km/h');

      expect(result).toBe('18,5 km/h (racha 32,1 km/h)');
    });

    it('formats speed only when gusts are absent', () => {
      const result = formatWind({ speedMax: 18.5 }, 'km/h');

      expect(result).toBe('18,5 km/h');
    });

    it('returns null when wind is undefined', () => {
      const result = formatWind(undefined, 'km/h');

      expect(result).toBeNull();
    });
  });

  describe('formatMoon', () => {
    it.each([
      [0, 'Luna nueva'],
      [0.15, 'Creciente cóncava'],
      [0.25, 'Cuarto creciente'],
      [0.38, 'Creciente gibosa'],
      [0.5, 'Luna llena'],
      [0.65, 'Menguante gibosa'],
      [0.75, 'Cuarto menguante'],
      [0.88, 'Menguante cóncava']
    ])('maps cycle phase %f to %s', (phase, expectedName) => {
      const result = formatMoon({ phase });

      expect(result?.phaseName).toBe(expectedName);
    });

    it('formats moonrise and moonset local times', () => {
      const result = formatMoon({
        phase: 0.5,
        moonrise: '2026-11-20T18:30',
        moonset: '2026-11-21T06:15'
      });

      expect(result).toEqual({
        phaseName: 'Luna llena',
        times: 'Salida: 18:30 · Puesta: 06:15'
      });
    });

    it('returns null when moon is undefined', () => {
      const result = formatMoon(undefined);

      expect(result).toBeNull();
    });
  });
});
