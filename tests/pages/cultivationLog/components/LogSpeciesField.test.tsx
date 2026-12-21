import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import '../../../../src/i18n/messages/plantRelations';
import LogSpeciesField from '../../../../src/pages/cultivationLog/components/LogFormDialog/LogSpeciesField';
import type { LogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import {
  initialLogFormValues,
  type LogFormValues
} from '../../../../src/pages/cultivationLog/utils/logForm';
import { searchPlants } from '../../../../src/services/plants.service';
import {
  LOG_BEAN_ID,
  LOG_BED_ID,
  LOG_TOMATO_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogGardenState,
  buildPlantSummary,
  LOG_PLANTS
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/plants.service', () => ({
  searchPlants: vi.fn()
}));

const TODAY = '2026-12-09';

function renderField(
  garden: LogGarden,
  type: LogFormValues['type'] = 'harvest'
) {
  const onValues = vi.fn();
  function Harness() {
    const [values, setValues] = useState<LogFormValues>({
      ...initialLogFormValues(TODAY),
      bedId: LOG_BED_ID,
      type
    });
    return (
      <LogSpeciesField
        values={values}
        errors={{}}
        garden={garden}
        today={TODAY}
        onChange={(patch) => {
          const next = { ...values, ...patch };
          setValues(next);
          onValues(next);
        }}
      />
    );
  }
  renderWithProviders(<Harness />);
  return onValues;
}

function optionTexts(name: string): (string | null)[] {
  return Array.from(
    screen.getByRole('combobox', { name }).querySelectorAll('option'),
    (option) => option.textContent
  );
}

const withRetired = buildLogGardenState(
  {},
  { kept: [buildCropHistoryEntry()] }
);

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(searchPlants).mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 5, totalPages: 0, totalItems: 0 }
  });
});

describe('LogSpeciesField', () => {
  it('suggests the plants that are or were in the bed', async () => {
    const onValues = renderField(withRetired);

    expect(optionTexts('Especie')).toEqual([
      'Elige una opción',
      'Judía',
      'Tomate',
      'Otra planta del catálogo'
    ]);
    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Especie' }),
      'Judía'
    );
    expect(onValues).toHaveBeenLastCalledWith(
      expect.objectContaining({ plantId: LOG_BEAN_ID })
    );
  });

  it('opens the search for another plant of the catalog', async () => {
    renderField(withRetired, 'pruning');

    await userEvent.selectOptions(
      screen.getByRole('combobox', { name: 'Especie (opcional)' }),
      'Otra planta del catálogo'
    );

    expect(
      screen.getByRole('combobox', { name: 'Buscar otra planta' })
    ).toBeInTheDocument();
  });

  it('shows only the search without plants to suggest', () => {
    renderField(buildLogGardenState({}, { beds: [] }));

    expect(screen.getAllByRole('combobox')).toHaveLength(1);
    expect(screen.getByRole('combobox', { name: 'Especie' })).toHaveAttribute(
      'aria-autocomplete',
      'list'
    );
  });

  it('offers to retry the plants and keeps the search', async () => {
    const retryPlants = vi.fn();
    renderField(
      buildLogGardenState({ plantsError: new Error('boom'), retryPlants })
    );

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(retryPlants).toHaveBeenCalledTimes(1);
    expect(
      screen.getByText('No hemos podido cargar las plantas del bancal.')
    ).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Especie' })).toHaveAttribute(
      'aria-autocomplete',
      'list'
    );
  });

  it('leaves out a plant of the bed that is no longer active', () => {
    renderField(
      buildLogGardenState({
        plantsById: new Map([
          ...LOG_PLANTS,
          [
            LOG_TOMATO_ID,
            buildPlantSummary(LOG_TOMATO_ID, 'Tomate', { status: 'DELETED' })
          ]
        ])
      })
    );

    expect(optionTexts('Especie')).not.toContain('Tomate');
  });
});
