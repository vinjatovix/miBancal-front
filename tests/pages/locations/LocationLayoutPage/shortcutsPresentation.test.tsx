import { screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildGreenhouseSummary } from '../../../fixtures/locations/buildGreenhouse';
import { buildInteractionGarden } from '../../../fixtures/locations/buildInteractionGarden';
import { dragGroundBed } from '../../../test-utils/planChangeWays';
import { MODE_NAMES } from '../../../fixtures/layoutModeNames';
import {
  namedButton,
  openInteractionPage,
  pepperCrop,
  restoreLayoutPage,
  stubLayoutPage,
  TOOL_NAMES,
  openSelectionSheet
} from '../../../test-utils/layoutInteractionPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
});

vi.mock('../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

vi.mock('../../../../src/services/plants.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildPlantsServiceMock();
});

vi.mock(
  '../../../../src/services/plantInstances.service',
  async (importOriginal) => {
    const mocks = await import('../../../test-utils/layoutServiceMocks');
    return {
      ...(await importOriginal<object>()),
      ...mocks.buildPlantInstancesServiceMock()
    };
  }
);

vi.mock('../../../../src/services/plantRelations.service', () => ({
  getPlantRelationsForPlants: vi.fn()
}));

vi.mock('../../../../src/services/seedLots.service', () => ({
  getAllSeedLotsByPlant: vi.fn().mockResolvedValue([])
}));

beforeEach(stubLayoutPage);

afterEach(() => {
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

type Presentation = readonly [
  name: string,
  visibleKey: string | null,
  announcedKeys: string
];

const SAVE_KEYS = 'Control+S Meta+S';
const POSITION = {
  mode: MODE_NAMES.position,
  layout: buildInteractionGarden({
    greenhouses: [
      buildGreenhouseSummary({
        id: 'house-1',
        name: 'Norte',
        position: { x: 500, y: 0 }
      })
    ]
  })
};

function keysOf(role: string, names: readonly Presentation[]) {
  return names.map(([name]) => {
    const control = screen.getByRole(role, { name });
    return [
      name,
      control.querySelector('kbd')?.textContent ?? null,
      control.getAttribute('aria-keyshortcuts')
    ];
  });
}

function emulateTouch(): void {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn()
  }));
}

describe('LocationLayoutPage - keys shown and announced', () => {
  it('presents the key of every mode', async () => {
    await openInteractionPage();
    const modes: readonly Presentation[] = [
      [MODE_NAMES.read, '1', '1'],
      [MODE_NAMES.position, '2', '2'],
      [MODE_NAMES.plants, '3', '3']
    ];

    expect(keysOf('radio', modes)).toEqual(modes);
  });

  it('presents the key of every sowing tool', async () => {
    await openInteractionPage();
    const tools: readonly Presentation[] = [
      ['Seleccionar y mover en grupo (V)', 'V', 'V'],
      ['Brochas de siembra (B)', 'B', 'B']
    ];

    expect(keysOf('button', tools)).toEqual(tools);
  });

  it('presents the key of every brush pattern', async () => {
    const { user } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.brush));
    const patterns: readonly Presentation[] = [
      ['Individual', 'P', 'P'],
      ['Hilera simple', 'H', 'H'],
      ['Doble hilera', 'D', 'D'],
      ['Tresbolillo (triangular)', 'T', 'T']
    ];

    expect(keysOf('button', patterns)).toEqual(patterns);
  });

  it('presents the key of every action of the selection', async () => {
    const { user } = await openInteractionPage();
    await user.click(namedButton(TOOL_NAMES.select));
    await user.click(pepperCrop());
    const actions: readonly Presentation[] = [
      ['Crear recordatorio', 'C', 'C'],
      ['Trasplantar', 'T', 'T'],
      ['Retirar del bancal (fin de ciclo)', 'R', 'R'],
      ['Duplicar seleccionadas', 'D', 'D Control+D Meta+D'],
      ['Eliminar seleccionadas', 'Supr', 'Delete'],
      ['Limpiar selección', 'Esc', 'Escape']
    ];

    expect(keysOf('button', actions)).toEqual(actions);
  });

  it('presents the key of every action of the bed menu', async () => {
    const { user } = await openInteractionPage(POSITION);
    await user.click(namedButton('Acciones del bancal Suelo'));
    const actions: readonly Presentation[] = [
      ['Rotar bancal', 'R', 'R'],
      ['Devolver a sin colocar', 'U', 'U'],
      ['Editar bancal', 'E', 'E'],
      ['Duplicar bancal', 'D', 'D Control+D Meta+D'],
      ['Ver plagas y enfermedades de este bancal', 'P', 'P'],
      ['Eliminar bancal', 'Supr', 'Delete']
    ];

    expect(keysOf('menuitem', actions)).toEqual(actions);
  });

  it('presents the key of every action of the greenhouse menu', async () => {
    const { user } = await openInteractionPage(POSITION);
    screen.getByRole('button', { name: /^Invernadero Norte/ }).focus();
    await user.keyboard('{Enter}');
    await user.click(namedButton('Acciones de Norte'));
    const actions: readonly Presentation[] = [
      ['Editar', 'E', 'E'],
      ['Girar', 'R', 'R'],
      ['Sacar del plano', 'U', 'U'],
      ['Borrar', 'Supr', 'Delete']
    ];

    expect(keysOf('menuitem', actions)).toEqual(actions);
  });

  it('presents the keys of the floating tools', async () => {
    await openInteractionPage();
    const tools: readonly Presentation[] = [
      ['Acercar', '+', 'Plus'],
      ['Alejar', '−', '-'],
      ['Capas', 'L', 'L'],
      ['Pantalla completa', 'Mayús + F', 'Shift+F'],
      ['Centrar y restablecer el zoom', 'F', 'F 0'],
      ['Deshacer', 'Ctrl + Z', 'Control+Z Meta+Z'],
      ['Rehacer', 'Ctrl + Mayús + Z', 'Control+Shift+Z Meta+Shift+Z']
    ];

    expect(keysOf('button', tools)).toEqual(tools);
  });

  it('presents the keys of the top bar in beds mode', async () => {
    await openInteractionPage(POSITION);
    const snaps: readonly Presentation[] = [
      ['Ajustar a la rejilla', 'G', 'G'],
      ['Alinear con los bancales vecinos', 'H', 'H']
    ];
    const actions: readonly Presentation[] = [
      ['Añadir', 'A', 'A'],
      ['Exportar a PDF', 'X', 'X']
    ];

    expect(keysOf('switch', snaps)).toEqual(snaps);
    expect(keysOf('button', actions)).toEqual(actions);
  });

  it('presents the key that adds an element while reading', async () => {
    await openInteractionPage({ mode: MODE_NAMES.read });
    const add: readonly Presentation[] = [['Añadir', 'A', 'A']];

    expect(keysOf('button', add)).toEqual(add);
  });

  it.each([MODE_NAMES.plants, MODE_NAMES.position])(
    'gives no key to discarding the changes in %s',
    async (mode) => {
      await openInteractionPage({ mode });
      const discard = namedButton('Descartar cambios');

      expect(discard.querySelector('kbd')).toBeNull();
      expect(discard).not.toHaveAttribute('aria-keyshortcuts');
    }
  );

  it.each([MODE_NAMES.plants, MODE_NAMES.position])(
    'presents the key that saves in %s',
    async (mode) => {
      await openInteractionPage({ mode });
      const save: readonly Presentation[] = [
        ['Guardar cambios', 'Ctrl + S', SAVE_KEYS]
      ];

      expect(keysOf('button', save)).toEqual(save);
    }
  );

  it('announces the key of the save button of a mobile', async () => {
    emulateTouch();
    await openInteractionPage(POSITION);
    dragGroundBed();
    const save: readonly Presentation[] = [['Guardar', null, SAVE_KEYS]];

    expect(keysOf('button', save)).toEqual(save);
  });

  it('announces the keys of the selected bed without showing them', async () => {
    emulateTouch();
    const { user } = await openInteractionPage(POSITION);
    await openSelectionSheet(user);
    const actions: readonly Presentation[] = [
      ['Rotar bancal', null, 'R'],
      ['Editar bancal', null, 'E'],
      ['Devolver a sin colocar', null, 'U'],
      ['Duplicar bancal', null, 'D Control+D Meta+D'],
      ['Ver plagas y enfermedades de este bancal', null, 'P'],
      ['Eliminar bancal', null, 'Delete']
    ];

    expect(keysOf('button', actions)).toEqual(actions);
  });
});
