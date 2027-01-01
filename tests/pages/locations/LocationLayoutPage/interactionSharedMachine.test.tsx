import { waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  associationLine,
  isTransparent,
  namedButton,
  openInteractionPage,
  restoreLayoutPage,
  serveAssociation,
  showUnplacedCrops,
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

async function openMarked(): Promise<void> {
  const { user } = await openInteractionPage();
  await showUnplacedCrops(user);
  await user.click(namedButton('Seleccionar Albahaca'));
}

describe('LocationLayoutPage - one state for the whole plan', () => {
  it('lets the pointer through the association lines with a marked crop', async () => {
    await openMarked();

    await waitFor(() => expect(isTransparent(associationLine())).toBe(true));
  });

  it('goes to the brush in the top bar when a crop is marked', async () => {
    await openMarked();

    expect(namedButton(TOOL_NAMES.select)).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(namedButton(TOOL_NAMES.brush)).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });
});
