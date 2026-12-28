import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/beds';
import '../../../../src/i18n/messages/reminders';
import { getLocationForEdit } from '../../../../src/services/locations.service';
import { createReminder } from '../../../../src/services/reminders.service';
import { LOCATION_PERMISSIONS } from '../../../../src/types/Location/Location';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import { buildReminder } from '../../../fixtures/reminders/buildReminder';
import {
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  selectPepper,
  stubLayoutPage
} from '../../../test-utils/layoutInteractionPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return {
    ...mocks.buildLocationsServiceMock(),
    getAnomalyOutlook: vi.fn(),
    getLocationForEdit: vi.fn()
  };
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

vi.mock('../../../../src/services/reminders.service', () => ({
  createReminder: vi.fn()
}));

const SHARED = buildLocation({
  id: 'loc-1',
  permission: LOCATION_PERMISSIONS.editor
});

beforeEach(stubLayoutPage);

afterEach(() => {
  vi.unstubAllGlobals();
  restoreLayoutPage();
});

describe('shared location plan reminder creation', () => {
  it('creates a reminder from the shared plan surface without loading journal.ts', async () => {
    vi.mocked(getLocationForEdit).mockResolvedValue({
      location: SHARED,
      etag: '"1"'
    });
    vi.mocked(createReminder).mockResolvedValue(buildReminder());

    const { user } = await openInteractionPage();
    await selectPepper(user);

    await user.click(namedButton(/^Crear recordatorio/));

    const dialog = await screen.findByRole('dialog');
    await user.selectOptions(
      within(dialog).getByRole('combobox', { name: 'Tipo de tarea' }),
      'watering'
    );
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Recordatorio creado.')).toBeVisible();
    expect(createReminder).toHaveBeenCalledTimes(1);
  });
});
