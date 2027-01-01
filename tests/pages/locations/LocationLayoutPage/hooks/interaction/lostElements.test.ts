import { describe, expect, it } from 'vitest';

import {
  lostBetween,
  type PresentElements
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/lostElements';

function present({
  beds = [],
  greenhouses = [],
  crops = {}
}: {
  readonly beds?: readonly string[];
  readonly greenhouses?: readonly string[];
  readonly crops?: Readonly<Record<string, string>>;
}): PresentElements {
  return {
    bedIds: new Set(beds),
    greenhouseIds: new Set(greenhouses),
    bedIdByCrop: new Map(Object.entries(crops))
  };
}

describe('lostBetween', () => {
  it('loses what was present and is now absent', () => {
    expect(
      lostBetween(
        present({
          beds: ['bed-1', 'bed-2'],
          greenhouses: ['greenhouse-1'],
          crops: { 'crop-1': 'bed-2', 'crop-2': 'bed-2' }
        }),
        present({ beds: ['bed-2'], crops: { 'crop-1': 'bed-2' } })
      )
    ).toEqual({
      bedIds: new Set(['bed-1']),
      greenhouseIds: new Set(['greenhouse-1']),
      cropIds: new Set(['crop-2'])
    });
  });

  it('loses a crop that is now in another bed', () => {
    const beds = ['bed-1', 'bed-2'];

    expect(
      lostBetween(
        present({ beds, crops: { 'crop-1': 'bed-1', 'crop-2': 'bed-1' } }),
        present({ beds, crops: { 'crop-1': 'bed-2', 'crop-2': 'bed-1' } })
      )
    ).toEqual({
      bedIds: new Set(),
      greenhouseIds: new Set(),
      cropIds: new Set(['crop-1'])
    });
  });

  it('does not lose what was never present', () => {
    expect(
      lostBetween(
        present({}),
        present({ beds: ['bed-1'], crops: { 'crop-1': 'bed-1' } })
      )
    ).toBeNull();
  });

  it('does not lose anything when everything stays present', () => {
    const elements = {
      beds: ['bed-1'],
      greenhouses: ['greenhouse-1'],
      crops: { 'crop-1': 'bed-1' }
    };

    expect(lostBetween(present(elements), present(elements))).toBeNull();
  });
});
