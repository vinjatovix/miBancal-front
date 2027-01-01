import { act, renderHook } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useGreenhouseManagement } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useGreenhouseManagement';
import { useLayoutSelectionReminder } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutSelectionReminder';
import { useLocationBedActions } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationBedActions';
import { buildGreenhouseSummary } from '../../../../fixtures/locations/buildGreenhouse';
import { buildResolvedBed } from '../../../../fixtures/layoutTouchFixtures';
import { buildLocationLayout } from '../../../../fixtures/locations/buildLocationLayout';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';
import { createTestQueryClient } from '../../../../test-utils/createTestQueryClient';
import { createProvidersWrapper } from '../../../../test-utils/providersWrapper';

vi.mock('../../../../../src/services/beds.service', async () => {
  const mocks = await import('../../../../test-utils/layoutServiceMocks');
  return mocks.buildBedsServiceMock();
});

const BED = buildResolvedBed({ position: { x: 0, y: 0 } });
const BEDS = [BED];
const CROPS = [buildCropPlacementItem({ bedId: BED.id })];
const GREENHOUSE = buildGreenhouseSummary({ id: 'house-1' });
const LAYOUT = buildLocationLayout({ greenhouses: [GREENHOUSE] });

function useOpeners(isLocked: () => boolean) {
  const bed = useLocationBedActions({
    locationId: LAYOUT.location.id,
    onDeselectBed: vi.fn(),
    onSelectBed: vi.fn(),
    isLocked
  });
  const greenhouses = useGreenhouseManagement(
    LAYOUT.location.id,
    LAYOUT,
    { nameOf: () => GREENHOUSE.name },
    isLocked
  );
  const reminder = useLayoutSelectionReminder({
    selectedCrops: CROPS,
    beds: BEDS,
    isLocked
  });
  return {
    openAll: () => {
      bed.setIsEditOpen(true);
      bed.setIsDeleteOpen(true);
      greenhouses.openEdit(GREENHOUSE.id);
      reminder.open();
    },
    openDialogs: [
      bed.isEditOpen,
      bed.isDeleteOpen,
      greenhouses.editing !== null,
      reminder.selection !== null
    ]
  };
}

function openEveryDialog(isPlanLocked: boolean): readonly boolean[] {
  const Providers = createProvidersWrapper(createTestQueryClient());
  const { result } = renderHook(() => useOpeners(() => isPlanLocked), {
    wrapper: ({ children }) => (
      <MemoryRouter>
        <Providers>{children}</Providers>
      </MemoryRouter>
    )
  });
  act(() => result.current.openAll());
  return result.current.openDialogs;
}

describe('dialogs that change the plan', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('open when the plan accepts changes', () => {
    expect(openEveryDialog(false)).toEqual([true, true, true, true]);
  });

  it('stay closed while the plan is locked', () => {
    expect(openEveryDialog(true)).toEqual([false, false, false, false]);
  });
});
