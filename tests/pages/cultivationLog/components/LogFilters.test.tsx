import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogFilters from '../../../../src/pages/cultivationLog/components/LogFilters/LogFilters';
import type { LogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import type { CultivationLogFilters } from '../../../../src/pages/cultivationLog/utils/cultivationLogFilters';
import {
  LOG_BED_ID,
  LOG_CROP_ID,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogGardenState } from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const TODAY = '2026-12-09';
const UNKNOWN_CROP_ID = '0d7a1b52-5f2f-4c1e-9a77-1b2c3d4e5f60';

function renderFilters(
  filters: CultivationLogFilters = {},
  garden: LogGarden = buildLogGardenState()
) {
  const onChange = vi.fn();
  const onClear = vi.fn();
  const { unmount } = renderWithProviders(
    <LogFilters
      filters={filters}
      garden={garden}
      today={TODAY}
      activeFilterCount={Object.keys(filters).length}
      onChange={onChange}
      onClear={onClear}
    />
  );
  const region = screen.getByRole('region', { name: 'Filtros' });
  const field = (name: string) =>
    within(region).getByRole('combobox', { name });
  return {
    region,
    field,
    onChange,
    onClear,
    unmount,
    user: userEvent.setup()
  };
}

function optionTexts(select: HTMLElement): (string | null)[] {
  return Array.from(
    select.querySelectorAll('option'),
    (option) => option.textContent
  );
}

describe('LogFilters', () => {
  it('offers the seven types and the beds with their location', () => {
    const { field } = renderFilters();

    expect(optionTexts(field('Tipo de labor'))).toEqual([
      'Todas',
      'Riego',
      'Abonado',
      'Poda',
      'Cosecha',
      'Tratamiento',
      'Trasplante',
      'Recuperación'
    ]);
    expect(optionTexts(field('Bancal'))).toEqual([
      'Todos',
      'Bancal norte · Huerto Norte',
      'Bancal sur · Huerto Norte'
    ]);
  });

  it('names the bed of each crop until a bed is chosen', () => {
    const garden = buildLogGardenState();
    const unfiltered = renderFilters({}, garden);
    expect(optionTexts(unfiltered.field('Cultivo'))).toContain(
      'Tomate · Cherry · sembrado el 3 de abril · Bancal norte'
    );
  });

  it('keeps the active crops when the history fails', () => {
    const { field } = renderFilters(
      { bedId: LOG_BED_ID },
      buildLogGardenState({ historyError: new Error('boom') })
    );

    expect(optionTexts(field('Cultivo'))).toEqual([
      'Todos',
      'Tomate · Cherry · sembrado el 3 de abril'
    ]);
  });

  it('changes the type and empties the crop of another bed', async () => {
    const { field, onChange, user } = renderFilters({
      plantInstanceId: LOG_CROP_ID
    });

    await user.selectOptions(field('Bancal'), 'Bancal sur · Huerto Norte');

    expect(onChange).toHaveBeenLastCalledWith({
      bedId: LOG_OTHER_BED_ID,
      plantInstanceId: undefined
    });

    await user.selectOptions(field('Tipo de labor'), 'Cosecha');

    expect(onChange).toHaveBeenLastCalledWith({
      plantInstanceId: LOG_CROP_ID,
      type: 'harvest'
    });
  });

  it('offers retired crops in their own group', () => {
    const { field } = renderFilters(
      { bedId: LOG_BED_ID },
      buildLogGardenState({}, { kept: [buildCropHistoryEntry()] })
    );

    expect(
      within(field('Cultivo')).getByRole('group', { name: 'Retirados' })
    ).toHaveTextContent('Judía · sembrado el 3 de abril');
  });

  it.each([
    [
      'a deleted bed',
      { bedId: LOG_DELETED_BED_ID },
      'Bancal',
      'Bancal no disponible'
    ],
    [
      'an unknown crop',
      { plantInstanceId: UNKNOWN_CROP_ID },
      'Cultivo',
      'Cultivo no disponible'
    ]
  ])('keeps %s chosen as not available', (_label, filters, name, text) => {
    const { field } = renderFilters(filters);

    expect(field(name)).toHaveDisplayValue(text);
  });

  it('does not call the chosen bed unavailable while the beds load', () => {
    const { field } = renderFilters(
      { bedId: LOG_DELETED_BED_ID },
      buildLogGardenState({ status: 'loading' })
    );

    expect(
      within(field('Bancal')).queryByRole('option', {
        name: 'Bancal no disponible'
      })
    ).not.toBeInTheDocument();
  });

  it('offers to clear only with an active filter', async () => {
    const empty = renderFilters();
    expect(
      within(empty.region).queryByRole('button', { name: 'Quitar filtros' })
    ).not.toBeInTheDocument();
    empty.unmount();

    const active = renderFilters({ type: 'harvest' });
    await active.user.click(
      within(active.region).getByRole('button', { name: 'Quitar filtros' })
    );

    expect(active.onClear).toHaveBeenCalledTimes(1);
  });

  it('shows and hides the panel with the toggle', async () => {
    const { region, user } = renderFilters({ type: 'harvest' });
    const toggle = within(region).getByRole('button', {
      name: 'Filtros (1)'
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(
      document.getElementById(toggle.getAttribute('aria-controls') ?? '')
    ).not.toHaveClass('log-filters__panel--collapsed');
  });
});
