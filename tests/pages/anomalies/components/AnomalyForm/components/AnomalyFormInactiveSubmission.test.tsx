import '@testing-library/jest-dom/vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AnomalyInlineEditForm } from '../../../../../../src/pages/anomalies/AnomalyDetail/components/AnomalyInlineEditForm';
import { getGardenInputList } from '../../../../../../src/services/gardenInputs.service';
import { updateAnomaly } from '../../../../../../src/services/anomalies.service';
import type { PaginatedResponse } from '../../../../../../src/types/api';
import type { GardenInputListItem } from '../../../../../../src/types/GardenInput/GardenInput';
import { buildAnomaly } from '../../../../../fixtures/anomalies/buildAnomaly';
import { renderWithProviders } from '../../../../../test-utils/renderWithProviders';

vi.mock('../../../../../../src/services/anomalies.service', () => ({
  updateAnomaly: vi.fn()
}));

vi.mock('../../../../../../src/services/gardenInputs.service', () => ({
  getGardenInputList: vi.fn()
}));

const mockedUpdateAnomaly = vi.mocked(updateAnomaly);
const mockedGetGardenInputList = vi.mocked(getGardenInputList);

const mockActiveInputsResponse: PaginatedResponse<GardenInputListItem> = {
  data: [
    {
      id: 'input-1',
      slug: 'jabon-potasico',
      name: 'Jabón potásico',
      category: 'defense',
      actions: ['insecticide'],
      status: 'active'
    }
  ],
  pagination: {
    page: 1,
    limit: 100,
    totalItems: 1,
    totalPages: 1
  }
};

describe('AnomalyInlineEditForm inactive remedy submission blockage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedGetGardenInputList.mockResolvedValue(mockActiveInputsResponse);
  });

  it('blocks submit with validation error when inactive remedy is present', async () => {
    const user = userEvent.setup();
    const anomaly = buildAnomaly({
      slug: 'pulgon-verde',
      remedies: [
        {
          input: 'insumo-inactivo',
          purposes: []
        }
      ]
    });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={anomaly}
        etag='"v1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );
    await screen.findByText('Inactivo / Retirado');

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    expect(
      screen.getByText('Debes retirar los remedios inactivos antes de guardar.')
    ).toBeInTheDocument();
    expect(mockedUpdateAnomaly).not.toHaveBeenCalled();
  });

  it('allows submit after removing inactive remedy', async () => {
    const user = userEvent.setup();
    const anomaly = buildAnomaly({
      slug: 'pulgon-verde',
      remedies: [
        {
          input: 'insumo-inactivo',
          purposes: []
        }
      ]
    });
    mockedUpdateAnomaly.mockResolvedValue({ anomaly, etag: '"v2"' });

    renderWithProviders(
      <AnomalyInlineEditForm
        anomaly={anomaly}
        etag='"v1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );
    await screen.findByText('Inactivo / Retirado');
    await user.click(
      screen.getByRole('button', {
        name: 'Eliminar remedio insumo-inactivo'
      })
    );

    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateAnomaly).toHaveBeenCalledWith(
        'pulgon-verde',
        { remedies: null },
        '"v1"'
      );
    });
  });
});
