import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { computeViewBox } from '../../../../components/beds/layout/utils/layoutGeometry';
import {
  LAYOUT_MODES,
  type DraftPlacement,
  type GreenhouseMeta,
  type LayoutMode,
  type ResolvedBed,
  type ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import { canRotateBed } from '../../../../components/beds/layout/utils/layoutBedPresentation';
import { findFreeBedPosition } from '../../../../shared/utils/bedDuplication/findFreeBedPosition';
import type {
  LocationLayoutResponse,
  UnplacedBedSummary
} from '../../../../types/Location/LocationLayout';
import { useBedDrag } from './useBedDrag';
import { useInteractionMode } from './interaction/useInteractionMode';
import {
  useSharedInteraction,
  type LayoutInteraction
} from './interaction/useLayoutInteraction';
import { usePlanLock } from './interaction/usePlanLock';
import { buildMetas } from './layoutBedMetas';
import { buildSaveRequest } from './layoutDraftOverlaps';
import { useLayoutGreenhouses } from './layoutGreenhouseMetas';
import {
  useGreenhouseEditing,
  type GreenhouseEditing
} from './useGreenhouseEditing';
import { revertPlacementAction } from './layoutPlacementRevert';
import {
  layoutItemLookup,
  serverPlacementLookup,
  useLayoutDraft,
  type PlacementEntry
} from './useLayoutDraft';
import {
  EDIT_ACTIONS,
  useLayoutEditHistory,
  type EditAction
} from './useLayoutEditHistory';
import { useLayoutConflicts } from './useLayoutConflicts';
import { useLayoutPlacementSave } from './useLayoutPlacementSave';
import { useLayoutRebase } from './useLayoutRebase';
import { useLayoutSelection } from './useLayoutSelection';
import { useLayoutSnapToggles } from './useLayoutSnapToggles';

export interface LayoutEditor {
  readonly mode: LayoutMode;
  readonly setMode: (mode: LayoutMode) => void;
  readonly gridSnapEnabled: boolean;
  readonly neighborSnapEnabled: boolean;
  readonly selectedId: string | null;
  readonly selectedGreenhouseId: string | null;
  readonly selectGreenhouse: (id: string | null) => void;
  readonly greenhouse: GreenhouseEditing;
  readonly nameOf: (id: string) => string;
  readonly placedBeds: readonly ResolvedBed[];
  readonly unplacedBeds: readonly UnplacedBedSummary[];
  readonly overlappingBedIds: readonly string[];
  readonly greenhouseMetas: ReadonlyMap<string, GreenhouseMeta>;
  readonly placedGreenhouses: readonly ResolvedGreenhouse[];
  readonly unplacedGreenhouses: readonly GreenhouseMeta[];
  readonly conflictingGreenhouseIds: readonly string[];
  readonly viewBox: string;
  readonly dirty: boolean;
  readonly discardOpen: boolean;
  readonly selectedRotation: number;
  readonly toggleMode: () => void;
  readonly startPlanting: (bedId?: string) => void;
  readonly stopPlanting: () => void;
  readonly promptDiscard: () => void;
  readonly discard: () => void;
  readonly confirmDiscard: () => void;
  readonly cancelDiscard: () => void;
  readonly toggleGridSnap: () => void;
  readonly toggleNeighborSnap: () => void;
  readonly selectBed: (id: string) => void;
  readonly deselectBed: () => void;
  readonly moveBed: (id: string, dx: number, dy: number) => void;
  readonly beginBedDrag: (id: string, pointerType?: string) => void;
  readonly moveBedDrag: (dx: number, dy: number) => void;
  readonly endBedDrag: () => void;
  readonly cancelBedPress: () => void;
  readonly draggingBedId: string | null;
  readonly rotateBedBy: (id: string, delta: number) => void;
  readonly setSelectedRotation: (value: number) => void;
  readonly placeBed: (id: string) => void;
  readonly placeMany: (entries: readonly PlacementEntry[]) => void;
  readonly unplaceSelected: () => void;
  readonly renameBedInline: (id: string, newName: string) => void;
  readonly canUndo: boolean;
  readonly undo: () => void;
  readonly canRedo: boolean;
  readonly redo: () => void;
  readonly save: () => void;
}

export function useLayoutEditor(
  id: string,
  etag: string,
  layout: LocationLayoutResponse,
  sharedInteraction?: LayoutInteraction
): LayoutEditor {
  const interaction = useSharedInteraction(sharedInteraction);
  const { mode, setMode } = useInteractionMode(interaction);
  const isLocked = usePlanLock(interaction);
  const snap = useLayoutSnapToggles();
  const { gridSnapEnabled, neighborSnapEnabled } = snap;
  const { selectedId, setSelectedId, ...selection } =
    useLayoutSelection(interaction);
  const [discardOpen, setDiscardOpen] = useState(false);
  const metas = useMemo(() => buildMetas(layout), [layout]);
  const [inlineRenames, setInlineRenames] = useState<Map<string, string>>(
    () => new Map()
  );

  const renameBedInline = useCallback((bedId: string, newName: string) => {
    setInlineRenames((prev) => {
      const next = new Map(prev);
      next.set(bedId, newName);
      return next;
    });
  }, []);

  const getServerPlacement = useMemo(
    () => serverPlacementLookup(layout),
    [layout]
  );
  const exists = useMemo(() => layoutItemLookup(layout), [layout]);
  const draft = useLayoutDraft(getServerPlacement, exists);
  const { greenhouseMetas, placedGreenhouses, unplacedGreenhouses } =
    useLayoutGreenhouses(layout, draft.placements, getServerPlacement);
  const nameOf = useCallback(
    (itemId: string) =>
      inlineRenames.get(itemId) ??
      metas.get(itemId)?.name ??
      greenhouseMetas.get(itemId)?.name ??
      itemId,
    [inlineRenames, metas, greenhouseMetas]
  );

  const placementsRef = useRef(draft.placements);
  useEffect(() => {
    placementsRef.current = draft.placements;
  });

  const currentPlacement = useCallback(
    (bedId: string): DraftPlacement =>
      placementsRef.current.get(bedId) ?? getServerPlacement(bedId),
    [getServerPlacement]
  );

  const onRevert = useCallback(
    (action: EditAction) =>
      revertPlacementAction(action, {
        placeMany: draft.placeMany,
        current: currentPlacement
      }),
    [draft.placeMany, currentPlacement]
  );

  const history = useLayoutEditHistory({ onRevert, isLocked });
  const placedBeds = useMemo<readonly ResolvedBed[]>(() => {
    return [...metas.values()].flatMap((meta) => {
      const effective =
        draft.placements.get(meta.id) ?? getServerPlacement(meta.id);
      if (effective.position === null) return [];
      const resolvedName = inlineRenames.get(meta.id) ?? meta.name;
      return [
        {
          ...meta,
          name: resolvedName,
          position: effective.position,
          rotation: effective.rotation
        }
      ];
    });
  }, [metas, draft.placements, getServerPlacement, inlineRenames]);

  const unplacedBeds = useMemo<readonly UnplacedBedSummary[]>(() => {
    return [...metas.values()].flatMap((meta) => {
      const effective =
        draft.placements.get(meta.id) ?? getServerPlacement(meta.id);
      if (effective.position !== null) return [];
      const resolvedName = inlineRenames.get(meta.id) ?? meta.name;
      return [
        {
          ...meta,
          name: resolvedName,
          position: null,
          rotation: effective.rotation
        }
      ];
    });
  }, [metas, draft.placements, getServerPlacement, inlineRenames]);

  const bedDrag = useBedDrag({
    interaction,
    placedBeds,
    gridSnapEnabled,
    neighborSnapEnabled,
    currentPlacement,
    placeBed: draft.placeBed,
    pushHistory: history.push
  });
  const { resetDragPositions } = bedDrag;

  const placeMany = useCallback(
    (entries: readonly PlacementEntry[]) => {
      if (isLocked()) return;
      resetDragPositions();
      draft.placeMany(entries);
    },
    [isLocked, resetDragPositions, draft]
  );

  const hasPendingIn = useLayoutRebase({
    layout,
    interaction,
    draft,
    history,
    onRebased: resetDragPositions
  });
  const { markSaved } = draft;
  const { clear: clearHistory } = history;
  const onSaved = useCallback(() => {
    markSaved();
    clearHistory();
  }, [markSaved, clearHistory]);
  const saver = useLayoutPlacementSave({
    interaction,
    locationId: id,
    etag,
    layout,
    nameOf,
    hasPendingIn,
    onSaved
  });
  const { clearServerMarks, save: savePlacements, dismissConflict } = saver;
  useEffect(() => clearServerMarks(), [draft.placements, clearServerMarks]);

  const conflicts = useLayoutConflicts({
    placedBeds,
    placedGreenhouses,
    serverMarks: saver.serverMarks,
    nameOf
  });
  const conflictFree =
    conflicts.conflictingBedIds.length === 0 &&
    conflicts.conflictingGreenhouseIds.length === 0;
  useEffect(() => {
    if (conflictFree) dismissConflict();
  }, [conflictFree, dismissConflict]);

  const viewBox = useMemo(
    () =>
      computeViewBox({
        location: layout.location,
        placedBeds,
        greenhouses: placedGreenhouses
      }),
    [layout.location, placedBeds, placedGreenhouses]
  );

  const greenhouse = useGreenhouseEditing({
    placedBeds,
    placedGreenhouses,
    greenhouseMetas,
    viewBox,
    gridSnapEnabled,
    selectedGreenhouseId: selection.selectedGreenhouseId,
    selectGreenhouse: selection.selectGreenhouse,
    currentPlacement,
    placeMany,
    pushHistory: history.push,
    interaction
  });

  const undo = useCallback(() => {
    if (isLocked()) return;
    resetDragPositions();
    history.undo();
  }, [isLocked, resetDragPositions, history]);
  const redo = useCallback(() => {
    if (isLocked()) return;
    resetDragPositions();
    history.redo();
  }, [isLocked, resetDragPositions, history]);

  const rotateBedBy = useCallback(
    (bedId: string, delta: number) => {
      if (isLocked()) return;
      const bed = placedBeds.find((item) => item.id === bedId);
      if (canRotateBed(bed)) draft.rotateBed(bedId, bed.rotation + delta);
    },
    [isLocked, placedBeds, draft]
  );

  const setSelectedRotation = useCallback(
    (value: number) => {
      if (isLocked()) return;
      const bed = placedBeds.find((item) => item.id === selectedId);
      if (canRotateBed(bed)) draft.rotateBed(bed.id, value);
    },
    [isLocked, placedBeds, selectedId, draft]
  );

  const placeBed = useCallback(
    (bedId: string) => {
      if (isLocked()) return;
      const bed = metas.get(bedId);
      if (!bed) return;
      const from = currentPlacement(bedId);
      const position = findFreeBedPosition({
        bed,
        placedBeds,
        placedGreenhouses,
        frame: layout.location
      });
      resetDragPositions();
      draft.placeBed(bedId, { position, rotation: 0 });
      setSelectedId(bedId);
      history.push({ type: EDIT_ACTIONS.placeBed, bedId, from });
    },
    [
      isLocked,
      draft,
      metas,
      placedBeds,
      placedGreenhouses,
      layout.location,
      resetDragPositions,
      currentPlacement,
      history,
      setSelectedId
    ]
  );

  const save = useCallback(() => {
    const request = buildSaveRequest(
      draft.placements,
      metas,
      greenhouseMetas,
      layout
    );
    void savePlacements(request, conflicts.blockingMessage);
  }, [
    draft.placements,
    metas,
    greenhouseMetas,
    layout,
    conflicts.blockingMessage,
    savePlacements
  ]);

  const toggleMode = useCallback(() => {
    if (isLocked()) return;
    if (mode !== LAYOUT_MODES.position) {
      setMode(LAYOUT_MODES.position);
      return;
    }
    if (draft.dirty) {
      setDiscardOpen(true);
      return;
    }
    setMode(LAYOUT_MODES.read);
    setSelectedId(null);
  }, [isLocked, mode, setMode, draft.dirty, setSelectedId]);

  const startPlanting = useCallback(
    (bedId?: string) => {
      setMode(LAYOUT_MODES.plants);
      if (bedId) setSelectedId(bedId);
    },
    [setMode, setSelectedId]
  );

  const stopPlanting = useCallback(() => setMode(LAYOUT_MODES.read), [setMode]);

  const promptDiscard = useCallback(() => {
    if (!isLocked()) setDiscardOpen(true);
  }, [isLocked]);

  const discard = useCallback(() => {
    if (isLocked()) return;
    resetDragPositions();
    draft.discard();
    history.reset();
    setSelectedId(null);
  }, [isLocked, draft, resetDragPositions, history, setSelectedId]);

  const confirmDiscard = useCallback(() => {
    discard();
    setDiscardOpen(false);
    setMode(LAYOUT_MODES.read);
  }, [discard, setMode]);

  const cancelDiscard = useCallback(() => setDiscardOpen(false), []);
  const selectBed = useCallback(
    (bedId: string) => {
      resetDragPositions();
      setSelectedId(bedId);
    },
    [resetDragPositions, setSelectedId]
  );
  const deselectBed = useCallback(() => {
    resetDragPositions();
    setSelectedId(null);
  }, [resetDragPositions, setSelectedId]);

  const unplaceSelected = useCallback(() => {
    if (!selectedId || isLocked()) return;
    draft.unplaceBed(selectedId);
    deselectBed();
  }, [isLocked, selectedId, draft, deselectBed]);

  const selectedRotation =
    placedBeds.find((bed) => bed.id === selectedId)?.rotation ?? 0;

  return {
    mode,
    setMode,
    ...snap,
    ...selection,
    greenhouse,
    nameOf,
    selectedId,
    placedBeds,
    unplacedBeds,
    overlappingBedIds: conflicts.conflictingBedIds,
    greenhouseMetas,
    placedGreenhouses,
    unplacedGreenhouses,
    conflictingGreenhouseIds: conflicts.conflictingGreenhouseIds,
    viewBox,
    dirty: draft.dirty,
    discardOpen,
    selectedRotation,
    toggleMode,
    startPlanting,
    stopPlanting,
    promptDiscard,
    discard,
    confirmDiscard,
    cancelDiscard,
    selectBed,
    deselectBed,
    moveBed: bedDrag.moveBed,
    beginBedDrag: bedDrag.beginBedDrag,
    moveBedDrag: bedDrag.moveBedDrag,
    endBedDrag: bedDrag.endBedDrag,
    cancelBedPress: bedDrag.cancelBedPress,
    draggingBedId: bedDrag.draggingBedId,
    rotateBedBy,
    setSelectedRotation,
    placeBed,
    placeMany,
    unplaceSelected,
    renameBedInline,
    canUndo: history.canUndo,
    undo,
    canRedo: history.canRedo,
    redo,
    save
  };
}
