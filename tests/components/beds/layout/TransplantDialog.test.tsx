import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import TransplantDialog, {
  type TransplantDialogProps
} from '../../../../src/components/beds/layout/TransplantDialog/TransplantDialog';
import {
  buildDestinationGroups,
  type TransplantDestinationGroup
} from '../../../../src/pages/locations/LocationLayoutPage/hooks/transplantDestinations';
import type { TransplantPlan } from '../../../../src/pages/locations/LocationLayoutPage/hooks/transplantPlan';
import { buildBed } from '../../../fixtures/beds/buildBed';
import { omitKeys } from '../../../fixtures/omitKeys';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const GROUPS: readonly TransplantDestinationGroup[] = [
  {
    locationId: 'loc-1',
    locationName: 'Huerto',
    isCurrent: true,
    beds: [
      {
        id: 'bed-2',
        name: 'Bancal grande',
        bedType: 'raised_bed',
        locationId: 'loc-1',
        locationName: 'Huerto',
        placement: 'here'
      }
    ]
  }
];

function buildPlan(overrides: Partial<TransplantPlan> = {}): TransplantPlan {
  const crop = omitKeys(buildCropPlacementItem({ id: 'c1' }), ['position']);
  return {
    items: [crop, { ...crop, id: 'c2' }],
    sourceBedIds: new Set(['bed-1']),
    selectionBedIds: new Set(['bed-1']),
    excluded: { notLiving: 0, entersLater: 0 },
    minDay: '2026-12-01',
    maxDay: '2026-12-21',
    tooMany: false,
    ...overrides
  };
}

function renderDialog(overrides: Partial<TransplantDialogProps> = {}) {
  const props: TransplantDialogProps = {
    isOpen: true,
    plan: buildPlan(),
    day: '2026-12-21',
    dayError: null,
    mode: 'place',
    destinationPlacement: null,
    destinationList: {
      groups: GROUPS,
      isLoading: false,
      error: null,
      onRetry: vi.fn(),
      search: '',
      onSearchChange: vi.fn(),
      selectedId: null,
      onSelect: vi.fn()
    },
    onDayChange: vi.fn(),
    onModeChange: vi.fn(),
    onCancel: vi.fn(),
    onPlace: vi.fn(),
    onConfirm: vi.fn(),
    ...overrides
  };
  render(
    <MemoryRouter>
      <TransplantDialog {...props} />
    </MemoryRouter>
  );
  return props;
}

function withList(
  overrides: Partial<TransplantDialogProps['destinationList']>
): Partial<TransplantDialogProps> {
  return {
    destinationList: {
      groups: GROUPS,
      isLoading: false,
      error: null,
      onRetry: vi.fn(),
      search: '',
      onSearchChange: vi.fn(),
      selectedId: null,
      onSelect: vi.fn(),
      ...overrides
    }
  };
}

describe('TransplantDialog destinations', () => {
  it('lists the destinations grouped by location', () => {
    renderDialog();

    const radios = screen.getByRole('radiogroup', {
      name: 'Bancal de destino'
    });
    const group = within(radios).getByRole('group', { name: 'Huerto' });
    expect(
      within(group).getByRole('radio', {
        name: 'Bancal grande · Elevado'
      })
    ).toBeInTheDocument();
  });

  it('selects a destination on click', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderDialog(withList({ onSelect }));

    const radio = screen.getByRole('radio', {
      name: 'Bancal grande · Elevado'
    });
    expect(radio).not.toBeChecked();
    await user.click(radio);

    expect(onSelect).toHaveBeenCalledExactlyOnceWith('bed-2');
  });

  it('marks the selected destination', () => {
    renderDialog(withList({ selectedId: 'bed-2' }));

    expect(
      screen.getByRole('radio', { name: 'Bancal grande · Elevado' })
    ).toBeChecked();
  });

  it('shows the error with a retry and without actions', async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    renderDialog(withList({ error: new Error('offline'), onRetry }));

    await user.click(screen.getByRole('button', { name: /Reintentar/ }));

    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(
      screen.queryByRole('button', { name: 'Colocar en el plano' })
    ).not.toBeInTheDocument();
  });

  it('shows the empty state without a confirmation', () => {
    renderDialog(withList({ groups: [] }));

    expect(
      screen.getByText('No tienes otros bancales donde trasplantar')
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Colocar en el plano' })
    ).not.toBeInTheDocument();
  });

  it('shows the no results state for a search', () => {
    renderDialog(withList({ groups: [], search: 'zz' }));

    expect(
      screen.getByText('Ningún bancal coincide con la búsqueda')
    ).toBeInTheDocument();
  });

  it('shows the spinner instead of the list and the actions while loading', async () => {
    renderDialog(withList({ isLoading: true }));

    expect(await screen.findByText('Cargando bancales…')).toBeInTheDocument();
    expect(
      screen.queryByRole('radiogroup', { name: 'Bancal de destino' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Colocar en el plano' })
    ).not.toBeInTheDocument();
  });
});

describe('TransplantDialog mode and notes', () => {
  it('offers the mode only with a destination here', async () => {
    const user = userEvent.setup();
    const props = renderDialog({ destinationPlacement: 'here' });

    const modes = within(
      screen.getByRole('radiogroup', { name: 'Cómo trasplantar' })
    );
    expect(
      modes.getByRole('radio', { name: 'Colocar en el plano' })
    ).toBeChecked();
    const unplaced = modes.getByRole('radio', {
      name: 'Trasplantar sin colocar'
    });
    expect(unplaced).not.toBeChecked();
    await user.click(unplaced);

    expect(props.onModeChange).toHaveBeenCalledExactlyOnceWith('unplaced');
  });

  it('offers only the confirmation for another location', () => {
    renderDialog({ destinationPlacement: 'elsewhere', mode: 'unplaced' });

    expect(
      screen.queryByRole('radiogroup', { name: 'Cómo trasplantar' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Colocar en el plano' })
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Confirmar trasplante' })
    ).toBeInTheDocument();
  });

  it.each([
    ['tells', 'a seedbed', true, 1],
    ['does not tell', 'another bed', false, 0]
  ])(
    '%s that a move to %s is logged as pricking out',
    (_verb, _bed, isPrickingOut, count) => {
      renderDialog({
        ...withList({ selectedId: 'bed-2' }),
        destinationPlacement: 'here',
        isPrickingOut
      });

      expect(screen.queryAllByText('Se anotará como repicado')).toHaveLength(
        count
      );
    }
  );

  it('keeps the placement disabled without a destination', () => {
    renderDialog({ destinationPlacement: null });

    expect(
      screen.getByRole('button', { name: 'Colocar en el plano' })
    ).toBeDisabled();
  });

  it('goes to place on the plan with a destination here', async () => {
    const user = userEvent.setup();
    const props = renderDialog({ destinationPlacement: 'here' });

    await user.click(
      screen.getByRole('button', { name: 'Colocar en el plano' })
    );

    expect(props.onPlace).toHaveBeenCalledTimes(1);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('confirms without placing', async () => {
    const user = userEvent.setup();
    const props = renderDialog({
      destinationPlacement: 'here',
      mode: 'unplaced'
    });

    expect(
      screen.getByRole('radio', { name: 'Trasplantar sin colocar' })
    ).toBeChecked();
    await user.click(
      screen.getByRole('button', { name: 'Confirmar trasplante' })
    );

    expect(props.onConfirm).toHaveBeenCalledTimes(1);
    expect(props.onPlace).not.toHaveBeenCalled();
  });

  it('disables the confirmation while submitting', () => {
    renderDialog({
      destinationPlacement: 'elsewhere',
      mode: 'unplaced',
      isSubmitting: true
    });

    expect(
      screen.getByRole('button', { name: 'Confirmar trasplante' })
    ).toBeDisabled();
  });

  it('shows the failure of the last attempt', () => {
    renderDialog({ failureMessage: 'Un cultivo queda fuera del bancal.' });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Un cultivo queda fuera del bancal.'
    );
  });

  it('names the crop in the title of a single crop', () => {
    renderDialog({ plan: buildPlan({ items: [buildPlan().items[0]] }) });

    expect(
      screen.getByRole('dialog', { name: 'Trasplantar Tomate' })
    ).toBeInTheDocument();
  });

  it('counts the crops in the title of several crops', () => {
    renderDialog();

    expect(
      screen.getByRole('dialog', { name: 'Trasplantar 2 cultivos' })
    ).toBeInTheDocument();
  });

  it('notes the excluded crops', () => {
    renderDialog({
      plan: buildPlan({ excluded: { notLiving: 1, entersLater: 2 } })
    });

    expect(
      screen.getByText('1 no está vivo y queda fuera')
    ).toBeInTheDocument();
    expect(
      screen.getByText('2 entran después de hoy y quedan fuera')
    ).toBeInTheDocument();
  });

  it('warns about the limit without a confirmation', () => {
    renderDialog({ plan: buildPlan({ tooMany: true }) });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Puedes trasplantar 1000 cultivos como máximo. Has elegido 2. Quita cultivos de la selección.'
    );
    expect(
      screen.queryByRole('button', { name: 'Colocar en el plano' })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['afterToday', 'El día no puede ser posterior a hoy'],
    ['beforeEntry', 'El día no puede ser anterior al 01 dic 2026'],
    ['required', 'Elige el día del trasplante']
  ] as const)('shows the %s day error next to the field', (dayError, text) => {
    renderDialog({ dayError });

    expect(screen.getByLabelText('Día del trasplante')).toHaveAttribute(
      'aria-invalid',
      'true'
    );
    expect(screen.getByRole('alert')).toHaveTextContent(text);
  });

  it('sends the chosen day', () => {
    const props = renderDialog();

    fireEvent.change(screen.getByLabelText('Día del trasplante'), {
      target: { value: '2026-12-10' }
    });

    expect(props.onDayChange).toHaveBeenCalledExactlyOnceWith('2026-12-10');
  });

  it('limits the day between the first entry and today', () => {
    renderDialog();

    const field = screen.getByLabelText('Día del trasplante');
    expect(field).toHaveAttribute('min', '2026-12-01');
    expect(field).toHaveAttribute('max', '2026-12-21');
    expect(field).toHaveAccessibleDescription(
      'Desde el 01 dic 2026, cuando llegó el último a su bancal, hasta hoy'
    );
  });

  it('explains the first day of a single crop', () => {
    renderDialog({ plan: buildPlan({ items: buildPlan().items.slice(0, 1) }) });

    expect(
      screen.getByLabelText('Día del trasplante')
    ).toHaveAccessibleDescription(
      'Desde el 01 dic 2026, cuando llegó a su bancal, hasta hoy'
    );
  });

  it('only limits the day to today without a first entry', () => {
    renderDialog({ plan: buildPlan({ minDay: null }) });

    const field = screen.getByLabelText('Día del trasplante');
    expect(field).not.toHaveAttribute('min');
    expect(field).toHaveAccessibleDescription('Elige hoy o un día anterior');
  });

  it('cancels on Escape', async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.keyboard('{Escape}');

    expect(props.onCancel).toHaveBeenCalled();
  });
});

const NO_IDS: ReadonlySet<string> = new Set();

const BEDS = [
  buildBed({
    id: 'here-1',
    name: 'Bancal grande',
    bedType: 'raised_bed',
    locationId: 'loc-1',
    location: { id: 'loc-1', name: 'Huerto' },
    position: { x: 0, y: 0 }
  }),
  buildBed({
    id: 'far-1',
    name: 'Maceta lejana',
    bedType: 'container',
    locationId: 'loc-2',
    location: { id: 'loc-2', name: 'Azotea' },
    position: { x: 0, y: 0 }
  }),
  buildBed({
    id: 'far-2',
    name: 'Jardinera',
    bedType: 'container',
    locationId: 'loc-3',
    location: { id: 'loc-3', name: 'Terraza' },
    position: { x: 0, y: 0 }
  })
];

function SearchableDialog() {
  const [search, setSearch] = useState('');
  return (
    <TransplantDialog
      isOpen
      plan={buildPlan()}
      day="2026-12-21"
      dayError={null}
      mode="unplaced"
      destinationPlacement={null}
      destinationList={{
        groups: buildDestinationGroups(BEDS, 'loc-1', NO_IDS, search, NO_IDS),
        isLoading: false,
        error: null,
        onRetry: vi.fn(),
        search,
        onSearchChange: setSearch,
        selectedId: null,
        onSelect: vi.fn()
      }}
      onDayChange={vi.fn()}
      onModeChange={vi.fn()}
      onCancel={vi.fn()}
      onPlace={vi.fn()}
      onConfirm={vi.fn()}
    />
  );
}

function renderSearchable() {
  render(
    <MemoryRouter>
      <SearchableDialog />
    </MemoryRouter>
  );
}

function groupNames(): readonly (string | null)[] {
  const radios = screen.getByRole('radiogroup', { name: 'Bancal de destino' });
  return within(radios)
    .getAllByRole('group')
    .map((group) => group.querySelector('legend')?.textContent ?? null);
}

describe('TransplantDialog other locations', () => {
  it('shows one group per location with the current one first', () => {
    renderSearchable();

    expect(groupNames()).toEqual(['Huerto', 'Azotea', 'Terraza']);
    expect(
      within(screen.getByRole('group', { name: 'Azotea' })).getByRole('radio', {
        name: 'Maceta lejana · Maceta o contenedor · Azotea'
      })
    ).toBeInTheDocument();
  });

  it('finds the beds of a location by its name', async () => {
    const user = userEvent.setup();
    renderSearchable();

    await user.type(
      screen.getByLabelText('Buscar bancal o ubicación'),
      'terraza'
    );

    expect(groupNames()).toEqual(['Terraza']);
    expect(
      screen.getByRole('radio', {
        name: 'Jardinera · Maceta o contenedor · Terraza'
      })
    ).toBeInTheDocument();
  });

  it('shows the fixed text without a mode for another location', () => {
    renderDialog({ destinationPlacement: 'elsewhere', mode: 'unplaced' });

    expect(
      screen.getByText(
        'Los cultivos entran sin sitio en el bancal de destino. Después los colocas en el plano de su ubicación.'
      )
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('radio', { name: 'Colocar en el plano' })
    ).not.toBeInTheDocument();
  });
});

describe('TransplantDialog result', () => {
  const OUTCOME = {
    count: 2,
    bedName: 'Maceta lejana',
    locationId: 'loc-2',
    locationName: 'Azotea',
    isElsewhere: true
  };

  it('offers a link to the plan of the destination location that ends the result', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <MemoryRouter initialEntries={['/locations/loc-1/layout']}>
        <Routes>
          <Route
            path="/locations/loc-1/layout"
            element={
              <TransplantDialog
                {...renderlessProps()}
                result={{ outcome: OUTCOME, onClose }}
              />
            }
          />
          <Route path="/locations/loc-2/layout" element={<p>Plano Azotea</p>} />
        </Routes>
      </MemoryRouter>
    );
    const dialog = screen.getByRole('dialog', { name: 'Trasplante hecho' });
    expect(
      within(dialog).getByText(
        '2 cultivos están ahora en Maceta lejana, en Azotea. Están sin sitio: colócalos en el plano de esa ubicación.'
      )
    ).toBeInTheDocument();

    await user.click(
      within(dialog).getByRole('link', { name: 'Ir al plano de Azotea' })
    );

    expect(screen.getByText('Plano Azotea')).toBeInTheDocument();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('describes a single transplanted crop in the singular', () => {
    renderDialog({
      result: { outcome: { ...OUTCOME, count: 1 }, onClose: vi.fn() }
    });

    expect(
      screen.getByText(
        '1 cultivo está ahora en Maceta lejana, en Azotea. Está sin sitio: colócalo en el plano de esa ubicación.'
      )
    ).toBeInTheDocument();
  });

  it('closes the result', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderDialog({ result: { outcome: OUTCOME, onClose } });

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(onClose).toHaveBeenCalled();
  });
});

function renderlessProps(): TransplantDialogProps {
  return {
    isOpen: true,
    plan: buildPlan(),
    day: '2026-12-21',
    dayError: null,
    mode: 'unplaced',
    destinationPlacement: 'elsewhere',
    destinationList: {
      groups: GROUPS,
      isLoading: false,
      error: null,
      onRetry: vi.fn(),
      search: '',
      onSearchChange: vi.fn(),
      selectedId: null,
      onSelect: vi.fn()
    },
    onDayChange: vi.fn(),
    onModeChange: vi.fn(),
    onCancel: vi.fn(),
    onPlace: vi.fn(),
    onConfirm: vi.fn()
  };
}

describe('TransplantDialog main action', () => {
  it.each([
    ['place', 'Colocar en el plano'],
    ['unplaced', 'Confirmar trasplante']
  ] as const)('is a primary button when the mode is %s', (mode, name) => {
    renderDialog({ mode, destinationPlacement: 'here' });

    expect(screen.getByRole('button', { name })).toHaveClass(
      'app-button--primary'
    );
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveClass(
      'app-button--secondary'
    );
  });

  it('is a primary link in the result', () => {
    renderDialog({
      result: {
        outcome: {
          count: 2,
          bedName: 'Bancal grande',
          locationId: 'loc-2',
          locationName: 'Finca',
          isElsewhere: true
        },
        onClose: vi.fn()
      }
    });

    expect(screen.getByRole('link', { name: /Finca/ })).toHaveClass(
      'app-button--primary'
    );
  });
});
