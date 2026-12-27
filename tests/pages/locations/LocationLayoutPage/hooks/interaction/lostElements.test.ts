import { describe, expect, it } from 'vitest';

import {
  lostBetween,
  type PresentElements
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/lostElements';

function present({
  beds = [],
  greenhouses = [],
  crops = []
}: {
  readonly beds?: readonly string[];
  readonly greenhouses?: readonly string[];
  readonly crops?: readonly string[];
}): PresentElements {
  return {
    bedIds: new Set(beds),
    greenhouseIds: new Set(greenhouses),
    cropIds: new Set(crops)
  };
}

describe('lostBetween', () => {
  it('loses what was present and is now absent', () => {
    expect(
      lostBetween(
        present({
          beds: ['bed-1', 'bed-2'],
          greenhouses: ['greenhouse-1'],
          crops: ['crop-1', 'crop-2']
        }),
        present({ beds: ['bed-2'], crops: ['crop-1'] })
      )
    ).toEqual({
      bedIds: new Set(['bed-1']),
      greenhouseIds: new Set(['greenhouse-1']),
      cropIds: new Set(['crop-2'])
    });
  });

  it('does not lose what was never present', () => {
    expect(
      lostBetween(present({}), present({ beds: ['bed-1'], crops: ['crop-1'] }))
    ).toBeNull();
  });

  it('does not lose anything when everything stays present', () => {
    const elements = {
      beds: ['bed-1'],
      greenhouses: ['greenhouse-1'],
      crops: ['crop-1']
    };

    expect(lostBetween(present(elements), present(elements))).toBeNull();
  });
});
