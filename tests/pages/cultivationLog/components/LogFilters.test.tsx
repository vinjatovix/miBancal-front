import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogFilters from '../../../../src/pages/cultivationLog/components/LogFilters/LogFilters';
import type { LogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import type { LogPanelFilters } from '../../../../src/pages/cultivationLog/utils/cultivationLogFilters';
import {
  LOG_BED_ID,
  LOG_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogGardenState } from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const TODAY = '2026-12-09';
const UNKNOWN_CROP_ID = '0d7a1b52-5f2f-4c1e-9a77-1b2c3d4e5f60';

function renderFilters(
  filters: LogPanelFilters = {},
  garden: LogGarden = buildLogGardenState(),
  bedId?: string
) {
  const onChange = vi.fn();
  const onClear = vi.fn();
  const { unmount } = renderWithProviders(
    <LogFilters
      filters={filters}
      bedId={bedId}
      garden={garden}
      today={TODAY}
      activeFilterCount={Object.keys(filters).length}
      onChange={onChange}
      onClear={onClear}
    />
  );
  const region = screen.getByRole('region', { name: 'Filtros del cuaderno' });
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
  it('offers every type and no bed', () => {
    const { field } = renderFilters();

    expect(optionTexts(field('Tipo de labor'))).toEqual([
      'Todas',
      'Riego',
      'Abonado',
      'Deshierbe',
      'Cosecha',
      'Preparar la tierra',
      'Acolchado',
      'Siembra',
      'Aclareo',
      'Repicado',
      'Trasplante',
      'Trasplante desde vivero',
      'Entutorado',
      'Poda',
      'Tratamiento',
      'Recuperación',
      'Entrega'
    ]);
    expect(
      screen.queryByRole('combobox', { name: 'Bancal' })
    ).not.toBeInTheDocument();
  });

  it('names the bed of each crop until a bed is chosen', () => {
    const garden = buildLogGardenState();
    const unfiltered = renderFilters({}, garden);
    expect(optionTexts(unfiltered.field('Cultivo'))).toContain(
      'Tomate · Cherry · sembrado el 3 de abril · Bancal norte'
    );
    unfiltered.unmount();

    const filtered = renderFilters({}, garden, LOG_BED_ID);
    expect(optionTexts(filtered.field('Cultivo'))).toContain(
      'Tomate · Cherry · sembrado el 3 de abril'
    );
  });

  it('keeps the active crops when the history fails', () => {
    const { field } = renderFilters(
      {},
      buildLogGardenState({ historyError: new Error('boom') }),
      LOG_BED_ID
    );

    expect(optionTexts(field('Cultivo'))).toEqual([
      'Todos',
      'Tomate · Cherry · sembrado el 3 de abril'
    ]);
  });

  it('changes the type and keeps the crop', async () => {
    const { field, onChange, user } = renderFilters({
      plantInstanceId: LOG_CROP_ID
    });

    await user.selectOptions(field('Tipo de labor'), 'Cosecha');

    expect(onChange).toHaveBeenLastCalledWith({
      plantInstanceId: LOG_CROP_ID,
      type: 'harvest'
    });
  });

  it('filters by thinning', async () => {
    const { field, onChange, user } = renderFilters();

    await user.selectOptions(field('Tipo de labor'), 'Aclareo');

    expect(onChange).toHaveBeenLastCalledWith({ type: 'thinning' });
  });

  it('offers retired crops in their own group', () => {
    const { field } = renderFilters(
      {},
      buildLogGardenState({}, { kept: [buildCropHistoryEntry()] }),
      LOG_BED_ID
    );

    expect(
      within(field('Cultivo')).getByRole('group', { name: 'Retirados' })
    ).toHaveTextContent('Judía · sembrado el 3 de abril');
  });

  it('keeps an unknown crop chosen as not available', () => {
    const { field } = renderFilters({ plantInstanceId: UNKNOWN_CROP_ID });

    expect(field('Cultivo')).toHaveDisplayValue('Cultivo no disponible');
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

  it('applies date filters when typing in from input', async () => {
    const { region, onChange, user } = renderFilters();

    await user.type(within(region).getByLabelText('Desde'), '2026-12-01');

    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-12-01'
    });
  });

  it('applies date filters when typing in to input', async () => {
    const { region, onChange, user } = renderFilters({ from: '2026-12-01' });

    await user.type(within(region).getByLabelText('Hasta'), '2026-12-10');

    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-12-01',
      to: '2026-12-10'
    });
  });

  it('applies the last seven days shortcut', async () => {
    const { region, onChange, user } = renderFilters();

    await user.click(
      within(region).getByRole('button', { name: 'Últimos 7 días' })
    );

    expect(onChange).toHaveBeenLastCalledWith({
      from: '2026-12-03',
      to: '2026-12-09'
    });
  });
});
