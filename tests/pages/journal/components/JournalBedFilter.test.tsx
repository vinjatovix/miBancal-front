import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import '../../../../src/i18n/messages/journal';
import type { LogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import JournalBedFilter from '../../../../src/pages/journal/components/JournalBedFilter/JournalBedFilter';
import {
  LOG_BED_ID,
  LOG_DELETED_BED_ID,
  LOG_OTHER_BED_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogGardenState } from '../../../fixtures/cultivationLog/buildLogGarden';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

function renderFilter(
  bedId?: string,
  garden: LogGarden = buildLogGardenState()
) {
  const onChange = vi.fn();
  renderWithProviders(
    <JournalBedFilter garden={garden} bedId={bedId} onChange={onChange} />
  );
  return {
    onChange,
    field: screen.getByRole('combobox', { name: 'Bancal' }),
    user: userEvent.setup()
  };
}

function optionTexts(select: HTMLElement): (string | null)[] {
  return within(select)
    .getAllByRole('option')
    .map((option) => option.textContent);
}

describe('JournalBedFilter', () => {
  it('offers every bed with its location and every bed at once', () => {
    const { field } = renderFilter();

    expect(optionTexts(field)).toEqual([
      'Todos los bancales',
      'Bancal norte · Huerto Norte',
      'Bancal sur · Huerto Norte'
    ]);
    expect(field).toHaveDisplayValue('Todos los bancales');
  });

  it('shows the chosen bed', () => {
    const { field } = renderFilter(LOG_OTHER_BED_ID);

    expect(field).toHaveDisplayValue('Bancal sur · Huerto Norte');
  });

  it('is disabled while the beds load without calling the bed unavailable', () => {
    const { field } = renderFilter(
      LOG_DELETED_BED_ID,
      buildLogGardenState({ status: 'loading' })
    );

    expect(field).toBeDisabled();
    expect(field).toHaveDisplayValue('Cargando bancales…');
    expect(
      within(field).queryByRole('option', { name: 'Bancal no disponible' })
    ).not.toBeInTheDocument();
  });

  it('keeps a bed that is not in the list chosen as not available', () => {
    const { field } = renderFilter(LOG_DELETED_BED_ID);

    expect(field).toHaveDisplayValue('Bancal no disponible');
  });

  it.each([
    [undefined, 'Todos los bancales'],
    [LOG_BED_ID, 'Bancal no disponible']
  ])('shows %s as «%s» when the beds fail', (bedId, text) => {
    const garden = buildLogGardenState({
      status: 'error',
      beds: [],
      bedsById: new Map()
    });

    const { field } = renderFilter(bedId, garden);

    expect(field).toHaveDisplayValue(text);
  });

  it('chooses a bed and every bed', async () => {
    const { field, onChange, user } = renderFilter(LOG_BED_ID);

    await user.selectOptions(field, 'Bancal sur · Huerto Norte');
    expect(onChange).toHaveBeenLastCalledWith(LOG_OTHER_BED_ID);

    await user.selectOptions(field, 'Todos los bancales');
    expect(onChange).toHaveBeenLastCalledWith(undefined);
  });
});
