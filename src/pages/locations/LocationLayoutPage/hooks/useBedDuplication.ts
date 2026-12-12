import { useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';

import { t } from '../../../../i18n/core/t';
import { getBedForEdit, getBedList } from '../../../../services/beds.service';
import { useAuth } from '../../../../shared/auth/useAuth';
import { bedKeys } from '../../../../shared/reactQuery/bedKeys';
import { locationKeys } from '../../../../shared/reactQuery/locationKeys';
import { useToastActions } from '../../../../shared/toast/useToast';
import type {
  DuplicationProgress,
  DuplicationRequest,
  DuplicationResult
} from '../../../../shared/utils/bedDuplication/bedDuplicationTypes';
import { summarizeDuplication } from '../../../../shared/utils/bedDuplication/duplicationSummary';
import { hasLivingCrops } from '../../../../shared/utils/bedDuplication/livingCrops';
import type {
  LayoutCrop,
  LocationLayoutResponse,
  PlacedBedSummary
} from '../../../../types/Location/LocationLayout';
import { runBedDuplication, type DuplicationSource } from './bedDuplicationRun';
import { duplicationSuccessMessage } from './bedDuplicationMessages';

export type DuplicationPhase = 'idle' | 'form' | 'running' | 'summary';

export interface UseBedDuplicationParams {
  readonly locationId: string;
  readonly layout: LocationLayoutResponse;
  readonly blockedReason?: string;
  readonly onFitToView: (bedIds: readonly string[]) => void;
  readonly viewBox?: string;
}

export interface UseBedDuplicationReturn {
  readonly phase: DuplicationPhase;
  readonly isLoading: boolean;
  readonly bedName: string;
  readonly hasLiveCrops: boolean;
  readonly progress: DuplicationProgress | null;
  readonly result: DuplicationResult | null;
  readonly open: (bedId: string) => void;
  readonly confirm: (request: DuplicationRequest) => Promise<void>;
  readonly close: () => void;
}

interface Prepared {
  readonly source: DuplicationSource;
  readonly takenNames: readonly string[];
  readonly liveCrops: readonly LayoutCrop[];
}

function toSource(
  bed: PlacedBedSummary,
  locationId: string,
  depth: number,
  environment: DuplicationSource['environment']
): DuplicationSource {
  return {
    id: bed.id,
    name: bed.name,
    width: bed.width,
    height: bed.height,
    depth,
    shape: bed.shape,
    bedType: bed.bedType,
    environment,
    position: bed.position,
    rotation: bed.rotation,
    locationId
  };
}

export function useBedDuplication({
  locationId,
  layout,
  blockedReason,
  onFitToView,
  viewBox
}: UseBedDuplicationParams): UseBedDuplicationReturn {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const userId = user?.id ?? '';
  const { showSuccessToast, showErrorToast } = useToastActions();
  const [phase, setPhase] = useState<DuplicationPhase>('idle');
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [targetName, setTargetName] = useState('');
  const [progress, setProgress] = useState<DuplicationProgress | null>(null);
  const [result, setResult] = useState<DuplicationResult | null>(null);
  const pendingFitIds = useRef<readonly string[]>([]);
  const sourceIdRef = useRef('');
  const openToken = useRef(0);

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

  const close = useCallback(() => {
    openToken.current += 1;
    setPhase('idle');
    setPrepared(null);
    setTargetName('');
    setProgress(null);
    setResult(null);
  }, []);

  const open = useCallback(
    (bedId: string) => {
      const bed = layout.placedBeds.find((candidate) => candidate.id === bedId);
      if (!bed || blockedReason) return;
      openToken.current += 1;
      const token = openToken.current;
      sourceIdRef.current = bedId;
      setPhase('form');
      setPrepared(null);
      setTargetName(bed.name);
      Promise.all([getBedForEdit(bedId), getBedList()])
        .then(([{ bed: detail }, beds]) => {
          if (token !== openToken.current) return;
          setPrepared({
            source: toSource(bed, locationId, detail.depth, detail.environment),
            takenNames: beds.map((candidate) => candidate.name),
            liveCrops: bed.crops
          });
        })
        .catch((error: unknown) => {
          if (token !== openToken.current) return;
          showErrorToast(error, t('bed.duplicate.load_error'));
          close();
        });
    },
    [layout, blockedReason, locationId, showErrorToast, close]
  );

  const finish = useCallback(
    (outcome: DuplicationResult, bedName: string) => {
      const figures = summarizeDuplication(outcome);
      const needsFit = outcome.created.some(
        (copy) => copy.placed && (copy.outsideFrame || copy.outsideView)
      );
      if (needsFit) {
        pendingFitIds.current = outcome.created
          .filter((copy) => copy.placed)
          .map((copy) => copy.id);
      }
      if (figures.isComplete) {
        showSuccessToast(duplicationSuccessMessage(outcome, bedName));
        close();
        return;
      }
      setResult(outcome);
      setProgress(null);
      setPhase('summary');
    },
    [showSuccessToast, close]
  );

  const confirm = useCallback(
    async (request: DuplicationRequest) => {
      if (!prepared) return;
      setPhase('running');
      setProgress({ current: 0, total: request.copies });
      try {
        const outcome = await runBedDuplication({
          source: prepared.source,
          request,
          takenNames: prepared.takenNames,
          obstacles: layout.placedBeds,
          frame: layout.location,
          liveCrops: prepared.liveCrops,
          viewBox,
          onProgress: setProgress
        });
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: locationKeys.layout(locationId)
          }),
          queryClient.invalidateQueries({
            queryKey: bedKeys.all(userId)
          })
        ]);
        finish(outcome, prepared.source.name);
      } catch (error) {
        showErrorToast(error, t('bed.list.error'));
        close();
      }
    },
    [
      prepared,
      layout,
      viewBox,
      queryClient,
      locationId,
      userId,
      finish,
      showErrorToast,
      close
    ]
  );

  return {
    phase,
    isLoading: phase === 'form' && prepared === null,
    bedName: targetName,
    hasLiveCrops: hasLivingCrops(prepared?.liveCrops ?? []),
    progress,
    result,
    open,
    confirm,
    close
  };
}
