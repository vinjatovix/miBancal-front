import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/journal';
import { buildLogGardenState } from '../../../fixtures/cultivationLog/buildLogGarden';
import { renderLogForm, setUpLogForm } from './logFormDialogHarness';

vi.mock('../../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn()
}));
vi.mock('../../../../src/services/cultivationLog.service', () => ({
  recordCultivationLogEntry: vi.fn()
}));
vi.mock('../../../../src/services/gardenInputs.service', () => ({
  getGardenInputCatalog: vi.fn()
}));
vi.mock('../../../../src/services/plants.service', () => ({
  searchPlants: vi.fn()
}));

beforeEach(() => {
  setUpLogForm();
});

describe('LogFormDialog (shared beds)', () => {
  it('renders shared bed option with owner and offers active and retired crops', async () => {
    const user = userEvent.setup();
    const sharedBed = {
      id: 'b-shared',
      name: 'Bancal 1',
      locationName: 'Huerto',
      permission: 'editor' as const,
      ownerUsername: 'ana'
    };
    const activeCrop = {
      id: 'crop-active',
      bedId: 'b-shared',
      plantId: 'p-1',
      plantName: 'Tomate',
      variety: 'San Marzano',
      sownAt: '2026-05-01',
      enteredAt: '2026-05-01',
      isLiving: true,
      isRetired: false,
      isOffered: true
    };
    const retiredCrop = {
      id: 'crop-retired',
      bedId: 'b-shared',
      plantId: 'p-1',
      plantName: 'Tomate',
      sownAt: '2026-04-01',
      enteredAt: '2026-04-01',
      isLiving: false,
      isRetired: true,
      isOffered: true
    };
    const garden = buildLogGardenState({
      beds: [sharedBed],
      bedsById: new Map([[sharedBed.id, sharedBed]]),
      activeGroups: [
        {
          key: 'p-1:active',
          plantName: 'Tomate',
          variety: 'San Marzano',
          crops: [activeCrop],
          bedId: 'b-shared'
        }
      ],
      retiredGroups: [
        {
          key: 'p-1:retired',
          plantName: 'Tomate',
          crops: [retiredCrop],
          bedId: 'b-shared'
        }
      ]
    });

    renderLogForm(garden);

    const bedSelect = screen.getByRole('combobox', { name: 'Bancal' });
    expect(
      within(bedSelect).getByRole('option', {
        name: 'Bancal 1 · Huerto (ana)'
      })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Un cultivo' }));
    await user.selectOptions(bedSelect, 'Bancal 1 · Huerto (ana)');

    const cropSelect = screen.getByRole('combobox', { name: 'Cultivo' });
    expect(
      within(cropSelect).getByRole('option', { name: /San Marzano/ })
    ).toBeInTheDocument();
    expect(
      within(
        within(cropSelect).getByRole('group', { name: 'Retirados' })
      ).getByRole('option', { name: /^Tomate · sembrado/i })
    ).toBeInTheDocument();
  });

  it('renders shared error notice while keeping owned beds available', () => {
    const ownBed = {
      id: 'b-own',
      name: 'Bancal Propio',
      locationName: 'Mi Huerto',
      permission: 'owner' as const
    };
    const retryShared = vi.fn();
    const garden = buildLogGardenState({
      beds: [ownBed],
      bedsById: new Map([[ownBed.id, ownBed]]),
      sharedError: new Error('Failed to load'),
      retryShared
    });

    renderLogForm(garden);

    expect(
      screen.getByText('No hemos podido cargar los huertos compartidos.')
    ).toBeVisible();

    const bedSelect = screen.getByRole('combobox', { name: 'Bancal' });
    expect(
      within(bedSelect).getByRole('option', {
        name: 'Bancal Propio · Mi Huerto'
      })
    ).toBeInTheDocument();
  });
});
