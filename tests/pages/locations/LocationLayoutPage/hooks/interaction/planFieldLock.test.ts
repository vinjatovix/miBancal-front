import { describe, expect, it } from 'vitest';

import { planFieldLock } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/planFieldLock';
import { SAVE_PHASES } from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/interaction/savePhases';
import { SAVING_LOCK } from '../../../../../test-utils/cropFieldLocks';

const OUTDATED_LOCK = {
  reason: 'El plano está guardado. Falta actualizarlo',
  keepsFocus: true
};

describe('planFieldLock', () => {
  it.each([
    { saving: SAVE_PHASES.saving, lock: SAVING_LOCK },
    { saving: SAVE_PHASES.savedReloading, lock: SAVING_LOCK },
    { saving: SAVE_PHASES.savedAwaitingReload, lock: OUTDATED_LOCK },
    { saving: SAVE_PHASES.failedAwaitingReload, lock: undefined },
    { saving: SAVE_PHASES.idle, lock: undefined }
  ])('explains the wait in the phase $saving', ({ saving, lock }) => {
    expect(planFieldLock({ saving })).toEqual(lock);
  });
});
