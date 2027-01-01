import { useMutation } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import {
  diffAdjustedBedIds,
  type PlacementSnapshot
} from '../../../../components/beds/layout/utils/layoutGeometry';
import '../../../../i18n/messages/layoutSaving';
import { t } from '../../../../i18n/core/t';
import {
  updateLocationLayout,
  type LocationLayoutWithMeta
} from '../../../../services/locations.service';
import { ApiError } from '../../../../shared/errors/ApiError';
import {
  parseLayoutConflict,
  type LayoutConflict
} from '../../../../shared/errors/layoutConflict';
import { TOAST_VARIANTS } from '../../../../shared/toast/toastStore';
import { useToastActions } from '../../../../shared/toast/useToast';
import { effectiveRotation } from '../../../../shared/utils/bedShape/bedShapeGeometry';
import {
  environmentChanges,
  type EnvironmentChange
} from '../../../../shared/utils/greenhouse/environmentChanges';
import type {
  LocationLayoutResponse,
  UpdateLocationLayoutRequest
} from '../../../../types/Location/LocationLayout';
import {
  environmentChangedMessage,
  ruleConflictMessage,
  type NameOf
} from './layoutConflictMessages';
import { LAYOUT_RELOADS, type LayoutReload } from './layoutReload';
import { useLayoutFeedbackToasts } from './useLayoutFeedbackToasts';
import { useLayoutRefresh } from './useLayoutRefresh';

export interface LayoutSaveRequest {
  readonly body: UpdateLocationLayoutRequest;
  readonly snapshots: readonly PlacementSnapshot[];
}

export const LAYOUT_SAVE_OUTCOMES = {
  saved: 'saved',
  ruleConflict: 'ruleConflict',
  concurrent: 'concurrent',
  error: 'error'
} as const;

export type LayoutSaveOutcome =
  | {
      readonly kind: typeof LAYOUT_SAVE_OUTCOMES.saved;
      readonly adjustedIds: readonly string[];
      readonly environmentChanges: readonly EnvironmentChange[];
    }
  | {
      readonly kind: typeof LAYOUT_SAVE_OUTCOMES.ruleConflict;
      readonly conflict: LayoutConflict;
    }
  | { readonly kind: typeof LAYOUT_SAVE_OUTCOMES.concurrent }
  | { readonly kind: typeof LAYOUT_SAVE_OUTCOMES.error };

export interface ServerConflictMarks {
  readonly bedIds: ReadonlySet<string>;
  readonly greenhouseIds: ReadonlySet<string>;
}

export interface UseLayoutSaveMutationParams {
  readonly locationId: string;
  readonly etag: string;
  readonly layout: LocationLayoutResponse;
  readonly nameOf: NameOf;
  readonly hasPendingIn: (layout: LocationLayoutResponse) => boolean;
  readonly onReloaded: (reload: LayoutReload) => void;
  readonly onSaved?: () => void;
}

export interface UseLayoutSaveMutationReturn {
  readonly save: (request: LayoutSaveRequest) => Promise<LayoutSaveOutcome>;
  readonly serverMarks: ServerConflictMarks;
  readonly clearServerMarks: () => void;
  readonly showConflict: (message: string) => void;
  readonly dismissConflict: () => void;
}

const RULE_CAUSES = new Set([
  'bedOverlap',
  'greenhouseOverlap',
  'structureBoundary'
]);

const NO_MARKS: ServerConflictMarks = {
  bedIds: new Set(),
  greenhouseIds: new Set()
};

function serverSnapshots(
  layout: LocationLayoutResponse
): readonly PlacementSnapshot[] {
  return [
    ...[...layout.placedBeds, ...layout.unplacedBeds].map((bed) => ({
      id: bed.id,
      position: bed.position,
      rotation: effectiveRotation(bed)
    })),
    ...layout.greenhouses.map(({ id, position, rotation }) => ({
      id,
      position,
      rotation
    }))
  ];
}

function areAllPresent(
  sent: readonly PlacementSnapshot[],
  layout: LocationLayoutResponse
): boolean {
  const presentIds = new Set(serverSnapshots(layout).map(({ id }) => id));
  return sent.every(({ id }) => presentIds.has(id));
}

function marksOf(conflict: LayoutConflict): ServerConflictMarks {
  const present = (ids: readonly (string | undefined)[]) =>
    new Set(ids.filter((id): id is string => Boolean(id)));
  return {
    bedIds: present([conflict.bedId, conflict.otherBedId]),
    greenhouseIds: present([conflict.greenhouseId, conflict.otherGreenhouseId])
  };
}

function classify(error: unknown): LayoutConflict | null {
  if (!(error instanceof ApiError)) return null;
  if (error.status === 412) return { cause: 'concurrentModification' };
  return error.status === 409 ? parseLayoutConflict(error.errors) : null;
}

export function useLayoutSaveMutation({
  locationId,
  etag,
  layout,
  nameOf,
  hasPendingIn,
  onReloaded,
  onSaved
}: UseLayoutSaveMutationParams): UseLayoutSaveMutationReturn {
  const toast = useToastActions();
  const feedback = useLayoutFeedbackToasts();
  const refresh = useLayoutRefresh(locationId);
  const [serverMarks, setServerMarks] = useState<ServerConflictMarks>(NO_MARKS);

  const mutation = useMutation<
    LocationLayoutWithMeta,
    unknown,
    UpdateLocationLayoutRequest
  >({
    mutationFn: (body) =>
      updateLocationLayout(locationId, body, refresh.cached()?.etag ?? etag)
  });

  const announceSaved = useCallback(() => {
    toast.showSuccessToast(t('bed.placement.save_success'));
  }, [toast]);

  const announceChangedElsewhere = useCallback(() => {
    toast.showToast({
      message: t('layoutSaving.changed_elsewhere'),
      variant: TOAST_VARIANTS.warning
    });
  }, [toast]);

  const announceEffects = useCallback(
    (adjustedIds: readonly string[], changes: readonly EnvironmentChange[]) => {
      if (adjustedIds.length > 0) {
        toast.showToast({
          message: t('bed.layout.adjusted_notice', {
            names: adjustedIds.map(nameOf).join(', ')
          }),
          variant: TOAST_VARIANTS.info
        });
      }
      const environment = environmentChangedMessage(changes);
      if (environment)
        toast.showToast({ message: environment, variant: TOAST_VARIANTS.info });
    },
    [toast, nameOf]
  );

  const finish = useCallback(
    (
      adjustedIds: readonly string[],
      changes: readonly EnvironmentChange[],
      announce: () => void
    ): LayoutSaveOutcome => {
      setServerMarks(NO_MARKS);
      feedback.dismissAll();
      onSaved?.();
      void refresh.invalidateRelated();
      announce();
      announceEffects(adjustedIds, changes);
      return {
        kind: LAYOUT_SAVE_OUTCOMES.saved,
        adjustedIds,
        environmentChanges: changes
      };
    },
    [refresh, onSaved, announceEffects, feedback]
  );

  const succeed = useCallback(
    async (
      request: LayoutSaveRequest,
      saved: LocationLayoutWithMeta
    ): Promise<LayoutSaveOutcome> => {
      const previous = refresh.cached()?.layout ?? layout;
      await refresh.write(saved);
      return finish(
        diffAdjustedBedIds(request.snapshots, serverSnapshots(saved.layout)),
        environmentChanges(previous, saved.layout),
        announceSaved
      );
    },
    [refresh, layout, finish, announceSaved]
  );

  const fail = useCallback(
    async (
      request: LayoutSaveRequest,
      error: unknown
    ): Promise<LayoutSaveOutcome> => {
      const conflict = classify(error);
      const reload =
        conflict?.cause === 'concurrentModification'
          ? await refresh.waitForReload()
          : null;
      const current = refresh.cached()?.layout;
      if (current && !hasPendingIn(current))
        return finish(
          [],
          environmentChanges(layout, current),
          areAllPresent(request.snapshots, current)
            ? announceSaved
            : announceChangedElsewhere
        );
      if (reload) {
        onReloaded(reload);
        if (reload === LAYOUT_RELOADS.refreshed)
          toast.showToast({
            message: t('bed.layout.concurrency_warning'),
            variant: TOAST_VARIANTS.warning
          });
        else announceChangedElsewhere();
        return { kind: LAYOUT_SAVE_OUTCOMES.concurrent };
      }
      if (conflict && RULE_CAUSES.has(conflict.cause)) {
        setServerMarks(marksOf(conflict));
        feedback.showConflict(ruleConflictMessage(conflict, nameOf));
        return { kind: LAYOUT_SAVE_OUTCOMES.ruleConflict, conflict };
      }
      feedback.showError(error);
      return { kind: LAYOUT_SAVE_OUTCOMES.error };
    },
    [
      refresh,
      hasPendingIn,
      finish,
      layout,
      announceSaved,
      announceChangedElsewhere,
      onReloaded,
      toast,
      nameOf,
      feedback
    ]
  );

  const { mutateAsync } = mutation;
  const save = useCallback(
    (request: LayoutSaveRequest) =>
      mutateAsync(request.body).then(
        (saved) => succeed(request, saved),
        (error: unknown) => fail(request, error)
      ),
    [mutateAsync, succeed, fail]
  );

  const clearServerMarks = useCallback(() => {
    setServerMarks((current) =>
      current.bedIds.size === 0 && current.greenhouseIds.size === 0
        ? current
        : NO_MARKS
    );
  }, []);

  return useMemo(
    () => ({
      save,
      serverMarks,
      clearServerMarks,
      showConflict: feedback.showConflict,
      dismissConflict: feedback.dismissConflict
    }),
    [save, serverMarks, clearServerMarks, feedback]
  );
}
