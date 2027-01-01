import { useCallback, useMemo } from 'react';

import type { ResolvedBed } from '../../../../components/beds/layout/utils/layoutTypes';
import { useToast } from '../../../../shared/toast/useToast';
import { todayCalendarDate } from '../../../../shared/utils/todayCalendarDate';
import type { BrushPatternType } from '../../../../types/PlantInstance/brushSelectionTypes';
import { useTransplantStage } from './interaction/useTransplantStage';
import { DESTINATION_PLACEMENTS } from './transplantDestinations';
import {
  PENDING_CHOICES,
  pendingOrigin,
  selectionLeftBehind,
  travellersOf,
  type PendingChoice
} from './transplantPending';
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
  TRANSPLANT_PHASES,
  withDestination,
  withPattern,
  type TransplantOriginPhase,
  type TransplantSession
} from './transplantSession';
import { transplantSuccessMessage } from './transplantSuccessMessage';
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
import type { TransplantView } from './useTransplantView';

export interface UseLayoutTransplantParams {
  readonly placement: ReturnType<typeof useLayoutPlantPlacement>;
  readonly beds: readonly ResolvedBed[];
  readonly locationId: string;
  readonly view: TransplantView;
}

const NO_IDS: ReadonlySet<string> = new Set();

export function useLayoutTransplant({
  placement,
  beds,
  locationId,
  view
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
    selectionBedIds: session?.plan.selectionBedIds ?? NO_IDS,
    selectedId: session?.destination?.id ?? null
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
    view.begin();
    changeStage({
      phase: TRANSPLANT_PHASES.choosing,
      session: openSession(plan, today)
    });
  };

  const cancel = () => {
    if (stage.isSubmitting()) return;
    view.restore();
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
    view.frame(placing.context.bed.id);
  };

  const backToChoosing = () => {
    if (session) changeStage({ phase: TRANSPLANT_PHASES.choosing, session });
  };

  const selectLeftBehind = (current: TransplantSession) =>
    placement.selectCropIds(
      selectionLeftBehind(
        current,
        [...placement.effectiveCropsByBed.values()].flat(),
        new Map(beds.map((bed) => [bed.id, bed]))
      )
    );

  const finish = (
    current: TransplantSession,
    from: TransplantOriginPhase,
    choice: PendingChoice | null
  ) => {
    const { plan: sent, placement: state } = current;
    placement.clearSelection();
    placement.clearHistory();
    showSuccessToast(
      transplantSuccessMessage({
        bed: current.destination?.name ?? '',
        moved: choice === null ? sent.items.length : state.positions.size,
        left: state.pending.length,
        choice,
        origin: pendingOrigin(current, beds),
        isUnplaced: from === TRANSPLANT_PHASES.choosing
      })
    );
    if (current.destination?.placement === DESTINATION_PLACEMENTS.elsewhere) {
      changeStage({
        phase: TRANSPLANT_PHASES.done,
        outcome: outcomeOf(current)
      });
      return;
    }
    leave(true, TRANSPLANT_FOCUS_TARGETS.selectionBar);
    if (choice === PENDING_CHOICES.leave) {
      selectLeftBehind(current);
      view.restore();
    }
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

  const send = (
    current: TransplantSession,
    from: TransplantOriginPhase,
    choice: PendingChoice | null
  ) => {
    const { destination, plan: chosen, day } = current;
    if (!destination || stage.isSubmitting()) return;
    const submitted = { ...current, failure: null, failureMark: null };
    changeStage({
      phase: TRANSPLANT_PHASES.submitting,
      session: submitted,
      from
    });
    const request = buildTransplantRequest(
      travellersOf(current, choice),
      destination.id,
      day,
      from === TRANSPLANT_PHASES.placing
        ? current.placement.positions
        : new Map()
    );
    mutation.mutate(
      {
        request,
        sourceBedIds: [...chosen.sourceBedIds],
        destinationBedId: destination.id,
        sourceLocationId: locationId,
        destinationLocationId: destination.locationId
      },
      {
        onSuccess: () => finish(current, from, choice),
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

  const leaveUnplaced = () => {
    if (!session?.destination || phase !== TRANSPLANT_PHASES.choosing) return;
    if (validateDay()) send(session, TRANSPLANT_PHASES.choosing, null);
  };

  const confirm = () => {
    if (!session || phase !== TRANSPLANT_PHASES.placing) return;
    if (!canConfirmPlacement(session.placement)) return;
    if (session.placement.pending.length === 0) {
      send(session, TRANSPLANT_PHASES.placing, null);
      return;
    }
    changeStage({ phase: TRANSPLANT_PHASES.resolvingPending, session });
  };

  const isResolvingPending = phase === TRANSPLANT_PHASES.resolvingPending;

  const resolvePending = (choice: PendingChoice) => {
    if (session && isResolvingPending)
      send(session, TRANSPLANT_PHASES.placing, choice);
  };

  const keepPlacing = () => {
    if (session && isResolvingPending)
      changeStage({ phase: TRANSPLANT_PHASES.placing, session, track: null });
  };

  const escape = () => {
    if (!placing.cancelGesture()) cancel();
  };

  const isPlacing =
    phase === TRANSPLANT_PHASES.placing ||
    isResolvingPending ||
    submittingFrom === TRANSPLANT_PHASES.placing;
  const framedBedId = isPlacing ? session?.destination?.id : undefined;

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
    setPattern: (pattern: BrushPatternType) =>
      updateSession((current) => withPattern(current, pattern)),
    startPlacing,
    backToChoosing,
    leaveUnplaced,
    confirm,
    resolvePending,
    keepPlacing,
    pendingOrigin:
      session && isResolvingPending ? pendingOrigin(session, beds) : null,
    closeResult: () => leave(true, TRANSPLANT_FOCUS_TARGETS.selectionBar),
    escape,
    placingGesture: placing.placingGesture,
    isPlacing,
    frameDestination:
      framedBedId === undefined ? null : () => view.frame(framedBedId),
    transplantButtonRef: focus.transplantButtonRef,
    selectionBarRef: focus.selectionBarRef
  };
}

export type LayoutTransplant = ReturnType<typeof useLayoutTransplant>;
