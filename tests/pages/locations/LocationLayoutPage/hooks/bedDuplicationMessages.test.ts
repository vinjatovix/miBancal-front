import { describe, expect, it } from 'vitest';

import {
  duplicationFailureMessage,
  duplicationSuccessMessage
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/bedDuplicationMessages';
import type { DuplicationOutcome } from '../../../../../src/shared/utils/bedDuplication/bedDuplicationTypes';
import { copyIdAt } from '../../../../fixtures/beds/bedDuplication';

function buildOutcome(
  copies: number,
  overrides: Partial<DuplicationOutcome> = {}
): DuplicationOutcome {
  return {
    copyIds: Array.from({ length: copies }, (_, index) => copyIdAt(index)),
    withCrops: false,
    outsideFrameCount: 0,
    needsFit: false,
    ...overrides
  };
}

describe('duplicationSuccessMessage', () => {
  it.each([
    [1, false, 'Se ha creado 1 copia de «Maceta».'],
    [4, false, 'Se han creado 4 copias de «Maceta».'],
    [1, true, 'Se ha creado 1 copia de «Maceta» con sus cultivos.'],
    [4, true, 'Se han creado 4 copias de «Maceta» con sus cultivos.']
  ])('describes %i copies with crops %s', (copies, withCrops, expected) => {
    expect(
      duplicationSuccessMessage(buildOutcome(copies, { withCrops }), 'Maceta')
    ).toBe(expected);
  });

  it('adds that one copy was left outside the frame', () => {
    const outcome = buildOutcome(2, { outsideFrameCount: 1, needsFit: true });

    expect(duplicationSuccessMessage(outcome, 'Maceta')).toBe(
      'Se han creado 2 copias de «Maceta». Una copia quedó fuera del marco del plano.'
    );
  });

  it('adds how many copies were left outside the frame', () => {
    const outcome = buildOutcome(10, { outsideFrameCount: 6, needsFit: true });

    expect(duplicationSuccessMessage(outcome, 'Maceta')).toBe(
      'Se han creado 10 copias de «Maceta». 6 copias quedaron fuera del marco del plano.'
    );
  });
});

describe('duplicationFailureMessage', () => {
  it.each([
    [
      'layoutChanged',
      'El plano había cambiado y no se ha creado ninguna copia. Se ha recargado; puedes volver a duplicar.'
    ],
    ['sourceMissing', 'El bancal ya no existe. Se ha recargado el plano.'],
    [
      'unconfirmed',
      'No se ha podido confirmar si se crearon las copias. Se ha recargado el plano para que lo revises.'
    ]
  ] as const)('explains the %s failure', (failure, expected) => {
    expect(duplicationFailureMessage(failure)).toBe(expected);
  });
});
