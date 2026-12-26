import { describe, expect, it } from 'vitest';

import {
  anomalyPath,
  familyPath,
  gardenInputPath,
  plantPath
} from '../../../src/shared/seo/recordPaths';

const PLANT_ID = 'b1f7f0c2-0f43-4a4c-9a0e-0f6d8f8f0001';

describe('plantPath', () => {
  it('uses the slug when the plant has one', () => {
    expect(plantPath({ id: PLANT_ID, slug: 'solanum-lycopersicum' })).toBe(
      '/plants/solanum-lycopersicum'
    );
  });

  it.each([
    ['is missing', undefined],
    ['is null', null],
    ['is empty', '']
  ])('uses the id when the slug %s', (_case, slug) => {
    expect(plantPath({ id: PLANT_ID, slug })).toBe(`/plants/${PLANT_ID}`);
  });
});

describe('record paths', () => {
  it.each([
    ['plant', (slug: string) => plantPath({ id: PLANT_ID, slug }), '/plants/'],
    ['family', familyPath, '/families/'],
    ['anomaly', anomalyPath, '/anomalies/'],
    ['garden input', gardenInputPath, '/garden-inputs/']
  ])('keeps the case and encodes the %s slug', (_type, toPath, prefix) => {
    expect(toPath('Amaryllidaceae')).toBe(`${prefix}Amaryllidaceae`);
    expect(toPath('piña & co/50%?#')).toBe(
      `${prefix}pi%C3%B1a%20%26%20co%2F50%25%3F%23`
    );
  });
});
