import { useCallback, useMemo } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/transplant';
import { useToast } from '../../../../shared/toast/useToast';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import { useTransplantStage } from './interaction/useTransplantStage';
import { DESTINATION_PLACEMENTS } from './transplantDestinations';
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
  TRANSPLANT_PHASES,
  withDestination,
  type TransplantMode,
  type TransplantOriginPhase,
  type TransplantSession
} from './transplantSession';
import type { useLayoutPlantPlacement } from './useLayoutPlantPlacement';
import { useTransplantDestinations } from './useTransplantDestinations';
import { useTransplantFailureReaction } from './useTransplantFailureReaction';
import {
  TRANSPLANT_FOCUS_TARGETS,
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
    () =>
      planTransplant(placement.selectedCrops, seedMarks.markedSeedIds, today),
    [placement.selectedCrops, seedMarks.markedSeedIds, today]
  );
  const block = transplantBlock(
    placement.selectedCropCount,
    plan,
    placement.hasChanges
  );
  const stage = useTransplantStage(placement.interaction);
  const { phase, session, submittingFrom, changeStage, updateSession } = stage;
  const focus = useTransplantFocus();
  const destinations = useTransplantDestinations({
    enabled: phase === TRANSPLANT_PHASES.choosing,
    currentLocationId: locationId,
    layoutBeds: beds,
    selectionBedIds: session?.plan.selectionBedIds ?? NO_IDS
  });
  const mutation = useTransplantMutation();
  const reactToFailure = useTransplantFailureReaction({
    effectiveCropsByBed: placement.effectiveCropsByBed,
    reportSaveConflict: placement.reportSaveConflict,
    removeDestination: destinations.removeDestination
  });
  const placing = useTransplantPlacementState({
    stage,
    beds,
    effectiveCropsByBed: placement.effectiveCropsByBed
  });

  const { focus: focusTarget } = focus;
  const { setSearch } = destinations;
  const { close } = stage;
  const leave = useCallback(
    (clearsSelection: boolean, target: TransplantFocusTarget | null) => {
      close(clearsSelection);
      setSearch('');
      focusTarget(target);
    },
    [close, focusTarget, setSearch]
  );

  const open = () => {
    if (block !== null) return;
    changeStage({
      phase: TRANSPLANT_PHASES.choosing,
      session: openSession(plan, today)
    });
  };

  const cancel = () => {
    if (stage.isSubmitting()) return;
    leave(
      false,
      phase === TRANSPLANT_PHASES.placing
        ? TRANSPLANT_FOCUS_TARGETS.button
        : null
    );
  };

  const chooseDestination = (id: string) => {
    const destination = findDestination(destinations.groups, id);
    if (destination)
      updateSession((current) => withDestination(current, destination));
  };

  const validateDay = (): boolean => {
    if (!session) return false;
    const dayError = sessionDayError(session);
    if (dayError) updateSession((current) => ({ ...current, dayError }));
    return dayError === null;
  };

  const startPlacing = () => {
    if (!session || !placing.context || !validateDay()) return;
    changeStage({ phase: TRANSPLANT_PHASES.placing, session, track: null });
  };

  const backToChoosing = () => {
    if (session) changeStage({ phase: TRANSPLANT_PHASES.choosing, session });
  };

  const finish = (current: TransplantSession) => {
    placement.clearSelection();
    placement.clearHistory();
    const params = successMessageParams(current);
    showSuccessToast(
      params.count === 1
        ? t('transplant.toast.success_one', params)
        : t('transplant.toast.success', params)
    );
    if (current.destination?.placement === DESTINATION_PLACEMENTS.elsewhere) {
      changeStage({
        phase: TRANSPLANT_PHASES.done,
        outcome: outcomeOf(current)
      });
      return;
    }
    leave(true, TRANSPLANT_FOCUS_TARGETS.selectionBar);
  };

  const reopen = (
    current: TransplantSession,
    origin: TransplantOriginPhase
  ) => {
    if (!stage.isSubmitting()) return;
    changeStage(
      origin === TRANSPLANT_PHASES.placing
        ? { phase: origin, session: current, track: null }
        : { phase: origin, session: current }
    );
  };

  const submit = () => {
    const destination = session?.destination;
    if (!session || !destination) return;
    const fromPlacing = phase === TRANSPLANT_PHASES.placing;
    if (fromPlacing && !canConfirmPlacement(session.placement)) return;
    if (!fromPlacing && !validateDay()) return;
    const from = fromPlacing
      ? TRANSPLANT_PHASES.placing
      : TRANSPLANT_PHASES.choosing;
    const submitted = { ...session, failure: null, failureMark: null };
    changeStage({
      phase: TRANSPLANT_PHASES.submitting,
      session: submitted,
      from
    });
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
          reopen(
            sessionAfterFailure(submitted, failure),
            phaseAfterFailure(failure, from)
          );
          reactToFailure(failure, destination.id);
        }
      }
    );
  };

  const escape = () => {
    if (!placing.cancelGesture()) cancel();
  };

  const isPlacing =
    phase === TRANSPLANT_PHASES.placing ||
    submittingFrom === TRANSPLANT_PHASES.placing;

  return {
    phase,
    plan,
    block,
    draft: session,
    destinations,
    outcome: stage.outcome,
    submittingFrom,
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
    closeResult: () => leave(true, TRANSPLANT_FOCUS_TARGETS.selectionBar),
    escape,
    placingGesture: placing.placingGesture,
    isPlacing,
    transplantButtonRef: focus.transplantButtonRef,
    selectionBarRef: focus.selectionBarRef
  };
}

export type LayoutTransplant = ReturnType<typeof useLayoutTransplant>;
