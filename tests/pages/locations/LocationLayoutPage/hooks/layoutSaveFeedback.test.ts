import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../../src/i18n/messages/beds';
import { t } from '../../../../../src/i18n/core/t';
import type { I18nKey } from '../../../../../src/i18n/core/types';
import { notifyLayoutSaveResult } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFeedback';
import {
  LAYOUT_SAVE_RESULTS,
  type LayoutSaveResult
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutSaveFailure';
import type { SpatialConflict } from '../../../../../src/shared/errors/spatialConflict';

const showErrorToast = vi.fn();
const showSuccessToast = vi.fn();
const clearHistory = vi.fn();

function notify(result: LayoutSaveResult) {
  notifyLayoutSaveResult(result, {
    showErrorToast,
    showSuccessToast,
    clearHistory
  });
}

function spatial(conflict: Partial<SpatialConflict>): LayoutSaveResult {
  return {
    kind: LAYOUT_SAVE_RESULTS.spatialConflict,
    conflict: { cause: 'bounds', samePosition: false, ...conflict },
    mark: null
  };
}

function conflictToast(message: string) {
  return { title: t('errors.conflict.title'), message };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('notifyLayoutSaveResult', () => {
  it.each([
    { remainingCount: undefined, title: 'Sin conexión' },
    {
      remainingCount: 2,
      title: 'Se ha guardado una parte. Quedan 2 cambios sin guardar'
    }
  ])(
    'blames the connection with the title $title',
    ({ remainingCount, title }) => {
      notify({
        kind: LAYOUT_SAVE_RESULTS.offline,
        ...(remainingCount !== undefined && { remainingCount })
      });

      expect(showErrorToast).toHaveBeenCalledWith({
        title,
        message: t('errors.offline.message')
      });
    }
  );

  it('clears the history and announces a successful save', () => {
    notify({ kind: LAYOUT_SAVE_RESULTS.ok });

    expect(clearHistory).toHaveBeenCalledTimes(1);
    expect(showSuccessToast).toHaveBeenCalledWith(
      t('bed.placement.save_success')
    );
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it.each([
    [
      'sownAt',
      'El servidor no acepta el día de siembra de Tomate. Corrígelo y vuelve a guardar.'
    ],
    [
      'variety',
      'El servidor no acepta la variedad de Tomate. Corrígela y vuelve a guardar.'
    ],
    [
      'plantedAt',
      'El servidor no acepta el día en que se plantó Tomate. Corrígelo y vuelve a guardar.'
    ],
    [
      'origin',
      'El servidor no acepta el origen de Tomate. Corrígelo y vuelve a guardar.'
    ],
    [
      'nursery',
      'El servidor no acepta el vivero de Tomate. Corrígelo y vuelve a guardar.'
    ],
    [
      'notes',
      'El servidor no acepta las notas de Tomate. Corrígelas y vuelve a guardar.'
    ]
  ] as const)('names the crop and its rejected %s', (field, message) => {
    notify({
      kind: LAYOUT_SAVE_RESULTS.cropDataRejected,
      cropName: 'Tomate',
      field
    });

    expect(showErrorToast).toHaveBeenCalledWith(null, message);
    expect(clearHistory).not.toHaveBeenCalled();
  });

  it('does nothing for a noop', () => {
    notify({ kind: LAYOUT_SAVE_RESULTS.noop });

    expect(clearHistory).not.toHaveBeenCalled();
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it.each<[string, Partial<SpatialConflict>, string]>([
    ['bounds', { cause: 'bounds' }, t('bed.placement.save_failure.bounds')],
    [
      'bounds with size',
      { cause: 'bounds', bedBoundsCm: { width: 120, height: 80.5 } },
      t('bed.placement.save_failure.bounds_with_size', {
        width: '120',
        height: '80,5'
      })
    ],
    [
      'internal spacing',
      { cause: 'internal' },
      t('bed.placement.save_failure.internal_spacing')
    ],
    [
      'internal spacing with distance',
      { cause: 'internal', distanceCm: 7.5, minRequiredCm: 10 },
      t('bed.placement.save_failure.internal_spacing_with_distance', {
        distance: '7,5',
        minRequired: '10'
      })
    ],
    [
      'internal spacing with only the distance',
      { cause: 'internal', distanceCm: 7.5 },
      t('bed.placement.save_failure.internal_spacing')
    ],
    [
      'internal same position',
      { cause: 'internal', samePosition: true, distanceCm: 0 },
      t('bed.placement.save_failure.same_position')
    ],
    [
      'existing spacing',
      { cause: 'existing' },
      t('bed.placement.save_failure.existing_spacing')
    ],
    [
      'existing spacing with distance',
      { cause: 'existing', distanceCm: 12.25, minRequiredCm: 30 },
      t('bed.placement.save_failure.existing_spacing_with_distance', {
        distance: '12,3',
        minRequired: '30'
      })
    ],
    [
      'existing spacing with only the minimum',
      { cause: 'existing', minRequiredCm: 30 },
      t('bed.placement.save_failure.existing_spacing')
    ],
    [
      'existing same position',
      { cause: 'existing', samePosition: true },
      t('bed.placement.save_failure.same_position')
    ]
  ])('explains a %s conflict', (_label, conflict, message) => {
    notify(spatial(conflict));

    expect(showErrorToast).toHaveBeenCalledWith(conflictToast(message));
    expect(clearHistory).not.toHaveBeenCalled();
  });

  it.each<[LayoutSaveResult, I18nKey]>([
    [
      { kind: LAYOUT_SAVE_RESULTS.generalConflict },
      'bed.placement.save_failure.general_conflict'
    ],
    [
      { kind: LAYOUT_SAVE_RESULTS.differentOwner },
      'bed.placement.save_failure.different_owner'
    ],
    [
      { kind: LAYOUT_SAVE_RESULTS.concurrentModification },
      'bed.placement.save_failure.concurrent_modification'
    ],
    [
      { kind: LAYOUT_SAVE_RESULTS.preconditionFailed },
      'bed.placement.save_failure.precondition_failed'
    ]
  ])('explains a $kind failure', (result, key) => {
    notify(result);

    expect(showErrorToast).toHaveBeenCalledWith(conflictToast(t(key)));
    expect(clearHistory).not.toHaveBeenCalled();
  });

  it.each<[LayoutSaveResult, I18nKey]>([
    [{ kind: LAYOUT_SAVE_RESULTS.error }, 'bed.placement.save_error'],
    [
      { kind: LAYOUT_SAVE_RESULTS.payloadTooLarge },
      'bed.placement.save_failure.payload_too_large'
    ],
    [
      { kind: LAYOUT_SAVE_RESULTS.removalReasonRejected },
      'bed.placement.save_failure.removal_reason_rejected'
    ]
  ])(
    'explains the $kind failure without a conflict title and keeps the history',
    (result, key) => {
      notify(result);

      expect(showErrorToast).toHaveBeenCalledExactlyOnceWith(null, t(key));
      expect(clearHistory).not.toHaveBeenCalled();
    }
  );

  it('tells which plants changed elsewhere without claiming that they were saved', () => {
    notify({ kind: LAYOUT_SAVE_RESULTS.changedElsewhere });

    expect(showErrorToast).toHaveBeenCalledExactlyOnceWith(
      conflictToast(
        'Alguna planta cambió en otro sitio y tu cambio en ella no se ha guardado.'
      )
    );
    expect(showSuccessToast).not.toHaveBeenCalled();
  });

  it.each([
    [5, 'Se ha guardado una parte. Quedan 5 cambios sin guardar'],
    [1, 'Se ha guardado una parte. Queda 1 cambio sin guardar']
  ])(
    'tells that a part was saved and the reason when %i changes remain',
    (remainingCount, title) => {
      notify({ kind: LAYOUT_SAVE_RESULTS.error, remainingCount });
      notify({
        kind: LAYOUT_SAVE_RESULTS.payloadTooLarge,
        remainingCount
      });
      notify({ kind: LAYOUT_SAVE_RESULTS.preconditionFailed, remainingCount });

      expect(showErrorToast.mock.calls).toEqual([
        [{ title, message: t('bed.placement.save_error') }],
        [
          {
            title,
            message: t('bed.placement.save_failure.payload_too_large')
          }
        ],
        [
          {
            title,
            message: t('bed.placement.save_failure.precondition_failed')
          }
        ]
      ]);
    }
  );

  it('only tells what remains when the lot is rejected after saving a part', () => {
    notify({
      kind: LAYOUT_SAVE_RESULTS.seedLotRejected,
      rejectedLotIds: ['lot-1'],
      remainingCount: 2
    });

    expect(showErrorToast).toHaveBeenCalledExactlyOnceWith({
      title: 'Se ha guardado una parte. Quedan 2 cambios sin guardar',
      message: ''
    });
  });

  it('does not show generic error toast nor clear history on seedLotRejected', () => {
    notify({
      kind: LAYOUT_SAVE_RESULTS.seedLotRejected,
      rejectedLotIds: ['lot-1']
    });

    expect(showErrorToast).not.toHaveBeenCalled();
    expect(showSuccessToast).not.toHaveBeenCalled();
    expect(clearHistory).not.toHaveBeenCalled();
  });
});
