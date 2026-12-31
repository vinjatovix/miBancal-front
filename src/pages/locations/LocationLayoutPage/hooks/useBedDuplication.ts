import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import { getLocationLayout } from '../../../../services/locations.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { cultivationLogKeys } from '../../../../shared/reactQuery/cultivationLogKeys';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { useToastActions } from '../../../../shared/toast/useToast';
import type {
  DuplicationOutcome,
  DuplicationRequest
} from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import { hasLivingCrops } from '../../../../shared/utils/bedDuplication/livingCrops';
import type {
  LocationLayoutResponse,
  PlacedBedSummary
} from '../../../../types/Location/LocationLayout';
import { classifyBedCopyFailure } from './bedCopyFailure';
import { runBedDuplication, type DuplicationSource } from './bedDuplicationRun';
import {
  duplicationFailureMessage,
  duplicationSuccessMessage
} from './bedDuplicationMessages';

export type DuplicationPhase = 'idle' | 'form' | 'running';

export interface UseBedDuplicationParams {
  readonly locationId: string;
  readonly layout: LocationLayoutResponse;
  readonly blockedReason?: string;
  readonly onFitToView: (bedIds: readonly string[]) => void;
  readonly viewBox?: string;
}

export interface UseBedDuplicationReturn {
  readonly phase: DuplicationPhase;
  readonly bedName: string;
  readonly hasLiveCrops: boolean;
  readonly errorMessage: string | null;
  readonly open: (bedId: string) => void;
  readonly confirm: (request: DuplicationRequest) => Promise<void>;
  readonly close: () => void;
}

function toSource(bed: PlacedBedSummary): DuplicationSource {
  return {
    id: bed.id,
    name: bed.name,
    width: bed.width,
    height: bed.height,
    shape: bed.shape,
    position: bed.position,
    rotation: bed.rotation
  };
}

function useFitCopiesWhenLoaded(
  phase: DuplicationPhase,
  layout: LocationLayoutResponse,
  onFitToView: (bedIds: readonly string[]) => void
) {
  const pendingFitIds = useRef<readonly string[]>([]);
  const sourceIdRef = useRef('');

  useEffect(() => {
    const expected = pendingFitIds.current;
    if (phase === 'running' || expected.length === 0) return;
    const loaded = expected.every((id) =>
      layout.placedBeds.some((bed) => bed.id === id)
    );
    if (!loaded) return;
    pendingFitIds.current = [];
    onFitToView([sourceIdRef.current, ...expected]);
  }, [phase, layout, onFitToView]);

  return useCallback((sourceId: string, outcome: DuplicationOutcome) => {
    if (!outcome.needsFit) return;
    sourceIdRef.current = sourceId;
    pendingFitIds.current = outcome.copyIds;
  }, []);
}

function useReloadAfterCopy(locationId: string) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';

  return useCallback(async () => {
    const layoutKey = locationKeys.layout(locationId);
    await queryClient.cancelQueries({ queryKey: layoutKey });
    await Promise.all([
      queryClient
        .query({
          queryKey: layoutKey,
          queryFn: () => getLocationLayout(locationId)
        })
        .catch(() => undefined),
      queryClient.invalidateQueries({ queryKey: bedKeys.all(userId) }),
      queryClient.invalidateQueries({
        queryKey: cultivationLogKeys.lists(userId)
      })
    ]);
  }, [queryClient, locationId, userId]);
}

export function useBedDuplication({
  locationId,
  layout,
  blockedReason,
  onFitToView,
  viewBox
}: UseBedDuplicationParams): UseBedDuplicationReturn {
  const { showSuccessToast, showErrorToast } = useToastActions();
  const [phase, setPhase] = useState<DuplicationPhase>('idle');
  const [sourceBed, setSourceBed] = useState<PlacedBedSummary | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const scheduleFit = useFitCopiesWhenLoaded(phase, layout, onFitToView);
  const reloadAfterCopy = useReloadAfterCopy(locationId);

  const close = useCallback(() => {
    setPhase('idle');
    setSourceBed(null);
    setErrorMessage(null);
  }, []);

  const open = useCallback(
    (bedId: string) => {
      const bed = layout.placedBeds.find((candidate) => candidate.id === bedId);
      if (!bed || blockedReason) return;
      setSourceBed(bed);
      setErrorMessage(null);
      setPhase('form');
    },
    [layout, blockedReason]
  );

  const fail = useCallback(
    async (error: unknown) => {
      const failure = classifyBedCopyFailure(error);
      if (failure === 'retryable') {
        setErrorMessage(t('bed.duplicate.retry_error'));
        setPhase('form');
        return;
      }
      await reloadAfterCopy();
      showErrorToast(duplicationFailureMessage(failure));
      close();
    },
    [reloadAfterCopy, showErrorToast, close]
  );

  const confirm = useCallback(
    async (request: DuplicationRequest) => {
      if (!sourceBed) return;
      setErrorMessage(null);
      setPhase('running');
      const outcome = await runBedDuplication({
        source: toSource(sourceBed),
        request,
        obstacles: layout.placedBeds,
        frame: layout.location,
        viewBox
      }).catch(async (error: unknown) => {
        await fail(error);
        return null;
      });
      if (!outcome) return;
      await reloadAfterCopy();
      scheduleFit(sourceBed.id, outcome);
      showSuccessToast(duplicationSuccessMessage(outcome, sourceBed.name));
      close();
    },
    [
      sourceBed,
      layout,
      viewBox,
      reloadAfterCopy,
      scheduleFit,
      showSuccessToast,
      close,
      fail
    ]
  );

  return {
    phase,
    bedName: sourceBed?.name ?? '',
    hasLiveCrops: hasLivingCrops(sourceBed?.crops ?? []),
    errorMessage,
    open,
    confirm,
    close
  };
}
