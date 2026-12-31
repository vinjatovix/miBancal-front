import { describe, expect, it } from 'vitest';

import { t } from '../../src/i18n/core/t';
import '../../src/i18n/messages/transplant';

describe('transplant dictionary keys', () => {
  it.each([
    [
      'transplant.block.unsaved',
      undefined,
      'Guarda o descarta los cambios antes de trasplantar'
    ],
    [
      'transplant.block.no_candidates',
      undefined,
      'Selecciona al menos un cultivo vivo que ya esté en su bancal'
    ],
    [
      'transplant.toast.moved',
      { count: 3, bed: 'Bancal 1' },
      '3 plantas trasplantadas a Bancal 1'
    ],
    [
      'transplant.destinations.option_elsewhere',
      { bed: 'Bancal 1', location: 'Azotea' },
      'Bancal 1 · Azotea'
    ],
    [
      'transplant.unplaced.select_nth',
      { plant: 'Lechuga', position: 2, total: 4 },
      'Seleccionar Lechuga (2 de 4)'
    ],
    [
      'transplant.unplaced.all_of_bed',
      { bed: 'Bancal 1' },
      'Seleccionar todos los cultivos sin sitio de Bancal 1'
    ],
    [
      'transplant.unplaced.hint',
      { bed: 'Bancal 1', count: 3 },
      'Traza en Bancal 1 para colocar 3 cultivos'
    ],
    [
      'transplant.unplaced.hint_one',
      { bed: 'Bancal 1' },
      'Traza en Bancal 1 para colocar 1 cultivo'
    ],
    [
      'transplant.unplaced.other_bed',
      { bed: 'Bancal 1' },
      'Los cultivos marcados son de otro bancal: Bancal 1. Traza allí para colocarlos.'
    ],
    [
      'transplant.unplaced.partial',
      { placed: 4, total: 6, missing: 2 },
      'Cultivos colocados: 4 de 6. Faltan 2.'
    ],
    [
      'transplant.unplaced.partial_one',
      { placed: 5, total: 6 },
      'Cultivos colocados: 5 de 6. Falta 1.'
    ],
    [
      'transplant.unplaced.none_fits',
      { missing: 2 },
      'Ningún cultivo cabe en el trazo. Faltan 2.'
    ],
    [
      'transplant.unplaced.none_fits_one',
      undefined,
      'El cultivo no cabe en el trazo. Falta 1.'
    ]
  ] as const)('translates %s', (key, params, expected) => {
    const result = t(key, params);

    expect(result).toBe(expected);
  });
});
