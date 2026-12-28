import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { LAYOUT_SHORTCUTS } from '../../../../../src/components/beds/layout/shortcuts/layoutShortcuts';
import LayoutKeyboardHelp from '../../../../../src/pages/locations/LocationLayoutPage/components/LayoutKeyboardHelp';
import * as sharedLocationModule from '../../../../../src/pages/locations/LocationLayoutPage/hooks/sharedLocation';

type HelpRow = readonly [action: string, keys: readonly string[]];

const HELP: readonly (readonly [group: string, rows: readonly HelpRow[]])[] = [
  [
    'Todo el plano',
    [
      ['Modo Ver', ['1']],
      ['Modo Colocar', ['2']],
      ['Modo Sembrar', ['3']],
      ['Encajar en la vista', ['F', '0']],
      ['Guardar', ['Ctrl + S']],
      ['Deshacer', ['Ctrl + Z']],
      ['Rehacer', ['Ctrl + Mayús + Z']],
      ['Cancelar o limpiar, paso a paso', ['Esc']]
    ]
  ],
  ['Ver', [['Ver plagas y enfermedades', ['P']]]],
  [
    'Colocar con bancal',
    [
      ['Rotar 90 grados', ['R']],
      ['Devolver a sin colocar', ['U']],
      ['Editar', ['E']],
      ['Duplicar bancal', ['D', 'Ctrl + D']],
      ['Ver plagas y enfermedades', ['P']],
      ['Eliminar', ['Supr']]
    ]
  ],
  [
    'Colocar con invernadero',
    [
      ['Editar', ['E']],
      ['Girar 90 grados', ['R']],
      ['Sacar del plano', ['U']],
      ['Borrar', ['Supr']]
    ]
  ],
  [
    'Colocar con el foco en un elemento',
    [
      ['Mover el bancal', ['Flechas']],
      ['Girar 1 grado a la izquierda', ['[']],
      ['Girar 1 grado a la derecha', [']']],
      ['Girar 90 grados el invernadero', ['R']]
    ]
  ],
  [
    'Sembrar',
    [
      ['Seleccionar', ['V']],
      ['Brocha con el último patrón', ['B']]
    ]
  ],
  [
    'Seleccionar',
    [
      ['Crear recordatorio', ['C']],
      ['Trasplantar', ['T']],
      ['Retirar del bancal', ['R']],
      ['Duplicar', ['D', 'Ctrl + D']],
      ['Eliminar', ['Supr']],
      ['Brocha con el patrón individual', ['P']]
    ]
  ],
  [
    'Brocha',
    [
      ['Patrón individual', ['P']],
      ['Hilera simple', ['H']],
      ['Doble hilera', ['D']],
      ['Tresbolillo', ['T']]
    ]
  ]
];

function rowOf(item: HTMLElement): HelpRow {
  const keys = [...item.querySelectorAll('kbd')];
  return [
    item.firstElementChild?.textContent ?? '',
    keys.map((key) => key.textContent)
  ];
}

async function openHelp() {
  const user = userEvent.setup();
  render(<LayoutKeyboardHelp />);
  await user.click(screen.getByRole('button', { name: 'Atajos de teclado' }));
  const dialog = screen.getByRole('dialog', {
    name: 'Atajos de teclado del diseñador'
  });
  return { user, dialog };
}

describe('LayoutKeyboardHelp', () => {
  it('stays closed until its button is clicked', () => {
    render(<LayoutKeyboardHelp />);

    expect(
      screen.getByRole('button', { name: 'Atajos de teclado' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each(HELP)('lists the shortcuts of «%s»', async (group, rows) => {
    const { dialog } = await openHelp();

    expect(
      within(dialog).getByRole('heading', { name: group })
    ).toBeInTheDocument();
    const list = within(dialog).getByRole('list', { name: group });
    expect(within(list).getAllByRole('listitem').map(rowOf)).toEqual(rows);
  });

  it('lists every shortcut of the table once', async () => {
    const { dialog } = await openHelp();

    expect(within(dialog).getAllByRole('listitem')).toHaveLength(
      LAYOUT_SHORTCUTS.length
    );
  });

  it('lets a screen reader read the keys', async () => {
    const { dialog } = await openHelp();

    expect(dialog.querySelectorAll('kbd').length).toBeGreaterThan(0);
    expect(dialog.querySelectorAll('kbd[aria-hidden="true"]')).toHaveLength(0);
  });

  it('closes dialog when clicking close button', async () => {
    const { user } = await openHelp();

    await user.click(
      screen.getAllByRole('button', { name: 'Cerrar panel de atajos' })[0]
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('lists every shortcut on a shared location', async () => {
    vi.spyOn(sharedLocationModule, 'useSharedLocationId').mockReturnValue(
      'loc-shared'
    );

    const { dialog } = await openHelp();

    expect(within(dialog).getAllByRole('listitem')).toHaveLength(
      LAYOUT_SHORTCUTS.length
    );
  });
});
