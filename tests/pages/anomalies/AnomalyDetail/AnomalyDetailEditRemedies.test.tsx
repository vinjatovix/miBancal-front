import '@testing-library/jest-dom/vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { PaginatedResponse } from '../../../../src/types/api';
import type { GardenInputListItem } from '../../../../src/types/GardenInput/GardenInput';
import { buildAnomaly } from '../../../fixtures/anomalies/buildAnomaly';
import { COLLABORATOR_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import {
  ETAG,
  mockedGetAnomalyBySlug,
  mockedGetAnomalyForEdit,
  mockedGetGardenInputList,
  mockedUpdateAnomaly,
  renderEditorialDetail,
  resetEditorialMocks
} from './anomalyDetailEditorial.helpers';

vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyBySlug: vi.fn(),
  getAnomalyForEdit: vi.fn(),
  updateAnomaly: vi.fn(),
  deleteAnomaly: vi.fn()
}));

vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputList: vi.fn()
}));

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

describe('AnomalyDetail inline edit remedies integration', () => {
  beforeEach(() => {
    resetEditorialMocks();
    mockedGetGardenInputList.mockResolvedValue(mockActiveInputsResponse);
  });

  it('preserves canonical ETag and sends remedies in update patch when linking remedy', async () => {
    const user = userEvent.setup();
    const updated = buildAnomaly({
      slug: 'pulgon-verde',
      remedies: [
        {
          input: 'jabon-potasico',
          purposes: ['preventive']
        }
      ]
    });
    mockedUpdateAnomaly.mockResolvedValue({ anomaly: updated, etag: '"v2"' });

    renderEditorialDetail(COLLABORATOR_TEST_TOKEN);
    await user.click(await screen.findByRole('button', { name: 'Editar' }));
    await screen.findByRole('group', { name: 'Editar anomalía' });

    expect(mockedGetAnomalyForEdit).toHaveBeenCalledWith(buildAnomaly().id);
    expect(mockedGetAnomalyForEdit).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ include: 'remedies' })
    );

    const selectInput = await screen.findByLabelText('Insumo del catálogo');
    await waitFor(() => {
      expect(
        screen.getByRole('option', { name: 'Jabón potásico' })
      ).toBeInTheDocument();
    });
    await user.selectOptions(selectInput, 'jabon-potasico');
    await user.click(screen.getByRole('button', { name: 'Vincular remedio' }));

    const remediesList = screen.getByRole('list');
    expect(
      within(remediesList).getByText('Jabón potásico')
    ).toBeInTheDocument();

    await user.click(screen.getByLabelText('Preventivo'));

    mockedGetAnomalyBySlug.mockResolvedValue(updated);
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }));

    await waitFor(() => {
      expect(mockedUpdateAnomaly).toHaveBeenCalledWith(
        'pulgon-verde',
        {
          remedies: [
            {
              input: 'jabon-potasico',
              purposes: ['preventive']
            }
          ]
        },
        ETAG
      );
    });

    expect(
      await screen.findByRole('heading', {
        level: 2,
        name: 'Remedios del catálogo'
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Jabón potásico')).toBeInTheDocument();
    expect(
      screen.queryByRole('group', { name: 'Editar anomalía' })
    ).not.toBeInTheDocument();
  });
});
