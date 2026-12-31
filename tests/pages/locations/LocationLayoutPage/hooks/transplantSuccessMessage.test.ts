import { describe, expect, it } from 'vitest';

import { PENDING_CHOICES } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPending';
import { transplantSuccessMessage } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/transplantSuccessMessage';

const { leave, bring } = PENDING_CHOICES;

describe('transplantSuccessMessage', () => {
  it.each([
    [20, 0, null, null, '20 plantas trasplantadas a B1'],
    [1, 0, null, null, '1 planta trasplantada a B1'],
    [
      14,
      6,
      leave,
      'lechugas',
      '14 plantas trasplantadas a B1. 6 siguen en lechugas'
    ],
    [
      1,
      1,
      leave,
      'lechugas',
      '1 planta trasplantada a B1. 1 sigue en lechugas'
    ],
    [
      14,
      6,
      leave,
      null,
      '14 plantas trasplantadas a B1. 6 siguen donde estaban'
    ],
    [14, 1, leave, null, '14 plantas trasplantadas a B1. 1 sigue donde estaba'],
    [
      14,
      6,
      bring,
      'lechugas',
      '14 plantas trasplantadas a B1 y 6 más sin colocar'
    ]
  ] as const)(
    'tells %i moved and %i left with the choice %s from %s',
    (moved, left, choice, origin, message) => {
      expect(
        transplantSuccessMessage({
          bed: 'B1',
          moved,
          left,
          choice,
          origin,
          isUnplaced: false
        })
      ).toBe(message);
    }
  );

  it.each([
    [20, '20 plantas trasplantadas a B1, sin colocar'],
    [1, '1 planta trasplantada a B1, sin colocar']
  ])('tells that %i moved without a place', (moved, message) => {
    expect(
      transplantSuccessMessage({
        bed: 'B1',
        moved,
        left: moved,
        choice: null,
        origin: 'lechugas',
        isUnplaced: true
      })
    ).toBe(message);
  });
});
