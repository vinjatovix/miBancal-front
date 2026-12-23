import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  associationLine,
  isTransparent,
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  serveAssociation,
  stubLayoutPage,
  TOOL_NAMES
} from '../../../test-utils/layoutInteractionPage';

vi.mock('../../../../src/services/locations.service', async () => {
  const mocks = await import('../../../test-utils/layoutServiceMocks');
  return mocks.buildLocationsServiceMock();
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

beforeEach(stubLayoutPage);

afterEach(restoreLayoutPage);

beforeEach(serveAssociation);

async function openPlacing(): Promise<void> {
  const { user } = await openInteractionPage();
  await user.click(namedButton('Colocar Albahaca'));
}

describe('LocationLayoutPage - one state for the whole plan', () => {
  it('lets the pointer through the association lines while placing a crop', async () => {
    await openPlacing();

    await waitFor(() => expect(isTransparent(associationLine())).toBe(true));
  });

  it('blocks the tools of the top bar while placing a crop', async () => {
    await openPlacing();

    expect(namedButton(TOOL_NAMES.select)).toBeDisabled();
    expect(namedButton(TOOL_NAMES.brush)).toBeDisabled();
  });
});
