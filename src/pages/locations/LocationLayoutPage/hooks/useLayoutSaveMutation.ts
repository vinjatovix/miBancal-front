import { useMutation } from '@tanstack/react-query';
import { useCallback, useMemo, useState } from 'react';

import {
  diffAdjustedBedIds,
  type PlacementSnapshot
} from '../../../../components/beds/layout/utils/layoutGeometry';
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
import { useLayoutFeedbackToasts } from './useLayoutFeedbackToasts';
import { useLayoutRefresh } from './useLayoutRefresh';

export interface LayoutSaveRequest {
  readonly body: UpdateLocationLayoutRequest;
  readonly snapshots: readonly PlacementSnapshot[];
}

export type LayoutSaveOutcome =
  | {
      readonly kind: 'saved';
      readonly adjustedIds: readonly string[];
      readonly environmentChanges: readonly EnvironmentChange[];
    }
  | { readonly kind: 'ruleConflict'; readonly conflict: LayoutConflict }
  | { readonly kind: 'concurrent' }
  | { readonly kind: 'error' };

export interface ServerConflictMarks {
  readonly bedIds: ReadonlySet<string>;
  readonly greenhouseIds: ReadonlySet<string>;
}

export interface UseLayoutSaveMutationParams {
  readonly locationId: string;
  readonly etag: string;
  readonly layout: LocationLayoutResponse;
  readonly nameOf: NameOf;
  readonly onConcurrent: () => void;
}

export interface UseLayoutSaveMutationReturn {
  readonly save: (request: LayoutSaveRequest) => Promise<LayoutSaveOutcome>;
  readonly saving: boolean;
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
  onConcurrent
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

  const announceSaved = useCallback(
    (adjustedIds: readonly string[], changes: readonly EnvironmentChange[]) => {
      toast.showSuccessToast(t('bed.layout.save_success'));
      if (adjustedIds.length > 0) {
        toast.showToast({
          message: t('bed.layout.adjusted_notice', {
            names: adjustedIds.map(nameOf).join(', ')
          }),
          variant: 'info'
        });
      }
      const environment = environmentChangedMessage(changes);
      if (environment)
        toast.showToast({ message: environment, variant: 'info' });
    },
    [toast, nameOf]
  );

  const succeed = useCallback(
    async (
      request: LayoutSaveRequest,
      saved: LocationLayoutWithMeta
    ): Promise<LayoutSaveOutcome> => {
      const previous = refresh.cached()?.layout ?? layout;
      refresh.write(saved);
      setServerMarks(NO_MARKS);
      feedback.dismissAll();
      await refresh.invalidateRelated();
      const adjustedIds = diffAdjustedBedIds(
        request.snapshots,
        serverSnapshots(saved.layout)
      );
      const changes = environmentChanges(previous, saved.layout);
      announceSaved(adjustedIds, changes);
      return { kind: 'saved', adjustedIds, environmentChanges: changes };
    },
    [refresh, layout, announceSaved, feedback]
  );

  const fail = useCallback(
    async (error: unknown): Promise<LayoutSaveOutcome> => {
      const conflict = classify(error);
      if (conflict?.cause === 'concurrentModification') {
        await refresh.reload().catch(() => undefined);
        onConcurrent();
        toast.showToast({
          message: t('bed.layout.concurrency_warning'),
          variant: 'warning'
        });
        return { kind: 'concurrent' };
      }
      if (conflict && RULE_CAUSES.has(conflict.cause)) {
        setServerMarks(marksOf(conflict));
        feedback.showConflict(ruleConflictMessage(conflict, nameOf));
        return { kind: 'ruleConflict', conflict };
      }
      feedback.showError(error);
      return { kind: 'error' };
    },
    [refresh, onConcurrent, toast, nameOf, feedback]
  );

  const { mutateAsync } = mutation;
  const save = useCallback(
    (request: LayoutSaveRequest) =>
      mutateAsync(request.body).then((saved) => succeed(request, saved), fail),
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
      saving: mutation.isPending,
      serverMarks,
      clearServerMarks,
      showConflict: feedback.showConflict,
      dismissConflict: feedback.dismissConflict
    }),
    [save, mutation.isPending, serverMarks, clearServerMarks, feedback]
  );
}
