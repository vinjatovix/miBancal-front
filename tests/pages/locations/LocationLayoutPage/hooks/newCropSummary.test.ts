import { expect, it } from 'vitest';

import { newCropSummary } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/newCropSummary';
import { CROP_ORIGINS } from '../../../../../src/shared/utils/cropOrigin';

const TODAY = '2026-12-25';

it.each([
  [TODAY, CROP_ORIGINS.other, 'Hoy · Otro'],
  [TODAY, CROP_ORIGINS.seed, 'Hoy · Semilla'],
  ['2026-12-04', CROP_ORIGINS.boughtSeedling, '04 dic 2026 · Plantón'],
  [TODAY, null, 'Hoy · Según el bancal'],
  ['', CROP_ORIGINS.other, 'Sin día · Otro']
])('sums up the day %s and the origin %s', (sowingDay, origin, summary) => {
  expect(newCropSummary({ sowingDay, today: TODAY }, origin)).toBe(summary);
});
