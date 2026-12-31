import { describe, expect, it, vi } from 'vitest';

import {
  CROP_DETAILS_STATUSES,
  type CropDetailsStatus
} from '../../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { buildPlanCommands } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/planCommands';

function duplicateWith(status: CropDetailsStatus) {
  const duplicateSelectedCrops = vi.fn();
  const notify = vi.fn();
  buildPlanCommands({
    placement: {
      cropDetails: { status },
      retirement: {},
      duplicateSelectedCrops
    } as never,
    transplant: { open: vi.fn(), block: null },
    changeMode: vi.fn(),
    closeSheet: vi.fn(),
    notify,
    isMobile: false
  }).duplicate();
  return { duplicateSelectedCrops, notify };
}

describe('buildPlanCommands duplicating', () => {
  it('explains the block when the data loads again', () => {
    const { duplicateSelectedCrops, notify } = duplicateWith(
      CROP_DETAILS_STATUSES.loading
    );

    expect(duplicateSelectedCrops).not.toHaveBeenCalled();
    expect(notify).toHaveBeenCalledExactlyOnceWith(
      'Espera a que carguen los datos del cultivo'
    );
  });

  it.each([CROP_DETAILS_STATUSES.ready, CROP_DETAILS_STATUSES.error])(
    'duplicates with the data in the status %s',
    (status) => {
      const { duplicateSelectedCrops, notify } = duplicateWith(status);

      expect(duplicateSelectedCrops).toHaveBeenCalledTimes(1);
      expect(notify).not.toHaveBeenCalled();
    }
  );
});
