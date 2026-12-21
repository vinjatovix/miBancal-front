import { useCallback, useMemo, useState } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import { useToast } from '../../../../shared/toast/useToast';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import { planTransplant, transplantBlock } from './transplantPlan';
import { canConfirmPlacement } from './transplantPlacementState';
import { buildTransplantRequest } from './transplantRequest';
import { classifyTransplantFailure } from './transplantFailure';
import {
  phaseAfterFailure,
  sessionAfterFailure
} from './transplantFailureSession';
import {
  findDestination,
  openSession,
  outcomeOf,
  sessionDayError,
  sessionPositions,
  successMessageParams,
  withDestination,
  type TransplantMode,
  type TransplantOutcome,
  type TransplantPhase,
  type TransplantSession
} from './transplantSession';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import { useTransplantDestinations } from './useTransplantDestinations';
import { useTransplantFailureReaction } from './useTransplantFailureReaction';
import {
  useTransplantFocus,
  type TransplantFocusTarget
} from './useTransplantFocus';
import { useTransplantMutation } from './useTransplantMutation';
import { useTransplantPlacementState } from './useTransplantPlacementState';
import { useTransplantSeedMarks } from './useTransplantSeedMarks';

export interface UseLayoutTransplantParams {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly beds: readonly ResolvedBed[];
  readonly locationId: string;
}

const NO_IDS: ReadonlySet<string> = new Set();

export function useLayoutTransplant({
  placement,
  beds,
  locationId
}: UseLayoutTransplantParams) {
  const { showSuccessToast } = useToast();
  const today = todayCalendarDate();
  const seedMarks = useTransplantSeedMarks(placement.selectedCropIds);
  const plan = useMemo(
    () => planTransplant(placement.actionCrops, seedMarks.markedSeedIds, today),
    [placement.actionCrops, seedMarks.markedSeedIds, today]
  );
  const block = transplantBlock(
    placement.selectedCropCount,
    plan,
    placement.hasChanges
  );
  const [phase, setPhase] = useState<TransplantPhase>('idle');
  const [session, setSession] = useState<TransplantSession | null>(null);
  const [outcome, setOutcome] = useState<TransplantOutcome | null>(null);
  const focus = useTransplantFocus();
  const destinations = useTransplantDestinations({
    enabled: phase === 'choosing',
    currentLocationId: locationId,
    selectionBedIds: session?.plan.selectionBedIds ?? NO_IDS
  });
  const mutation = useTransplantMutation();
  const reactToFailure = useTransplantFailureReaction({
    effectiveCropsByBed: placement.effectiveCropsByBed,
    reportSaveConflict: placement.reportSaveConflict,
    removeDestination: destinations.removeDestination
  });
  const placing = useTransplantPlacementState({
    phase,
    session,
    setSession,
    beds,
    effectiveCropsByBed: placement.effectiveCropsByBed
  });

  const { focus: focusTarget } = focus;
  const { setSearch } = destinations;
  const reset = useCallback(
    (target: TransplantFocusTarget | null) => {
      setPhase('idle');
      setSession(null);
      setOutcome(null);
      setSearch('');
      focusTarget(target);
    },
    [focusTarget, setSearch]
  );

  const open = () => {
    if (block !== null) return;
    setSession(openSession(plan, today));
    setPhase('choosing');
  };

  const cancel = () => reset(phase === 'placing' ? 'button' : null);

  const updateSession = (
    change: (current: TransplantSession) => TransplantSession
  ) => setSession((current) => (current ? change(current) : current));

  const chooseDestination = (id: string) => {
    const destination = findDestination(destinations.groups, id);
    if (destination)
      updateSession((current) => withDestination(current, destination));
  };

  const validateDay = (): boolean => {
    if (!session) return false;
    const dayError = sessionDayError(session);
    if (dayError) setSession({ ...session, dayError });
    return dayError === null;
  };

  const startPlacing = () => {
    if (!placing.context || !validateDay()) return;
    setPhase('placing');
  };

  const backToChoosing = () => setPhase('choosing');

  const finish = (current: TransplantSession) => {
    placement.clearSelection();
    placement.clearHistory();
    const params = successMessageParams(current);
    showSuccessToast(
      params.count === 1
        ? t('transplant.toast.success_one', params)
        : t('transplant.toast.success', params)
    );
    if (current.destination?.placement === 'elsewhere') {
      setOutcome(outcomeOf(current));
      setPhase('done');
      return;
    }
    reset('selectionBar');
  };

  const submit = () => {
    const destination = session?.destination;
    if (!session || !destination) return;
    const fromPlacing = phase === 'placing';
    if (fromPlacing && !canConfirmPlacement(session.placement)) return;
    if (!fromPlacing && !validateDay()) return;
    const returnPhase = fromPlacing ? 'placing' : 'choosing';
    const submitted = {
      ...session,
      returnPhase,
      failure: null,
      failureMark: null
    } as const;
    setSession(submitted);
    setPhase('submitting');
    const request = buildTransplantRequest(
      session.plan,
      destination.id,
      session.day,
      fromPlacing ? sessionPositions(session) : new Map()
    );
    mutation.mutate(
      {
        request,
        sourceBedIds: [...session.plan.sourceBedIds],
        destinationBedId: destination.id,
        sourceLocationId: locationId,
        destinationLocationId: destination.locationId
      },
      {
        onSuccess: () => finish(session),
        onError: (error) => {
          const failure = classifyTransplantFailure(error, request);
          setSession(sessionAfterFailure(submitted, failure));
          setPhase(phaseAfterFailure(failure, returnPhase));
          reactToFailure(failure, destination.id);
        }
      }
    );
  };

  const escape = () => {
    if (!placing.cancelGesture()) cancel();
  };

  const isPlacing =
    phase === 'placing' ||
    (phase === 'submitting' && session?.returnPhase === 'placing');

  return {
    phase,
    plan,
    block,
    draft: session,
    destinations,
    outcome,
    markedSeedIds: seedMarks.markedSeedIds,
    toggleSeed: seedMarks.toggleSeed,
    canConfirm: session ? canConfirmPlacement(session.placement) : false,
    layer: placing.layer,
    open,
    cancel,
    chooseDestination,
    setDay: (day: string) =>
      updateSession((current) => ({ ...current, day, dayError: null })),
    setMode: (mode: TransplantMode) =>
      updateSession((current) => ({ ...current, mode })),
    startPlacing,
    backToChoosing,
    submit,
    closeResult: () => reset('selectionBar'),
    escape,
    placingGesture: placing.placingGesture,
    isPlacing,
    transplantButtonRef: focus.transplantButtonRef,
    selectionBarRef: focus.selectionBarRef
  };
}

export type LayoutTransplant = ReturnType<typeof useLayoutTransplant>;
