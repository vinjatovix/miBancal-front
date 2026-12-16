import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { computeViewBox } from '../../../../components/beds/layout/utils/layoutGeometry';
import type {
  DraftPlacement,
  GreenhouseMeta,
  LayoutMode,
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../components/beds/layout/utils/layoutTypes';
import {
  applySnap,
  GRID_SPACING_CM,
  snapThresholdFor
} from '../../../../components/beds/layout/utils/snapConfig';
import {
  pointerKind,
  type PointerKind
} from '../../../../components/beds/layout/utils/pointerThreshold';
import { canRotateBed } from '../../../../components/beds/layout/utils/layoutBedPresentation';
import type {
  BedPosition,
  LocationLayoutResponse,
  UnplacedBedSummary
} from '../../../../types/Location/LocationLayout';
import { buildMetas } from './layoutBedMetas';
import { buildSaveRequest } from './layoutDraftOverlaps';
import { useLayoutGreenhouses } from './layoutGreenhouseMetas';
import {
  useGreenhouseEditing,
  type GreenhouseEditing
} from './useGreenhouseEditing';
import { revertPlacementAction } from './layoutPlacementRevert';
import { serverPlacementLookup, useLayoutDraft } from './useLayoutDraft';
import { useLayoutEditHistory, type EditAction } from './useLayoutEditHistory';
import { useLayoutConflicts } from './useLayoutConflicts';
import { useLayoutSaveMutation } from './useLayoutSaveMutation';
import { useLayoutSelection } from './useLayoutSelection';
import { useLayoutSnapToggles } from './useLayoutSnapToggles';

const BED_LONG_PRESS_MS = 300;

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
  readonly saving: boolean;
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
  readonly draggingBedId: string | null;
  readonly rotateBedBy: (id: string, delta: number) => void;
  readonly setSelectedRotation: (value: number) => void;
  readonly placeBed: (id: string) => void;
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
  layout: LocationLayoutResponse
): LayoutEditor {
  const [mode, setMode] = useState<LayoutMode>('read');
  const snap = useLayoutSnapToggles();
  const { gridSnapEnabled, neighborSnapEnabled } = snap;
  const { selectedId, setSelectedId, ...selection } = useLayoutSelection();
  const [discardOpen, setDiscardOpen] = useState(false);
  const rawDragPositions = useRef<Map<string, BedPosition>>(new Map());
  const bedDragRef = useRef<{ id: string; from: DraftPlacement } | null>(null);
  const bedArmedRef = useRef(false);
  const bedDragPointerRef = useRef<PointerKind>('mouse');
  const bedLongPressRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [draggingBedId, setDraggingBedId] = useState<string | null>(null);

  const resetDragPositions = useCallback(() => {
    rawDragPositions.current.clear();
  }, []);

  const clearBedLongPress = useCallback(() => {
    if (bedLongPressRef.current !== null) {
      clearTimeout(bedLongPressRef.current);
      bedLongPressRef.current = null;
    }
  }, []);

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
  const draft = useLayoutDraft(getServerPlacement);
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

  const history = useLayoutEditHistory({ onRevert });
  const onConcurrent = useCallback(() => {
    draft.discard();
    history.reset();
  }, [draft, history]);
  const saver = useLayoutSaveMutation({
    locationId: id,
    etag,
    layout,
    nameOf,
    onConcurrent
  });
  const {
    clearServerMarks,
    save: saveLayout,
    showConflict,
    dismissConflict
  } = saver;
  useEffect(() => clearServerMarks(), [draft.placements, clearServerMarks]);

  useEffect(() => clearBedLongPress, [clearBedLongPress]);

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
    placeMany: draft.placeMany,
    pushHistory: history.push
  });

  const moveBed = useCallback(
    (bedId: string, dx: number, dy: number) => {
      const bed = placedBeds.find((item) => item.id === bedId);
      if (!bed) return;
      const rawBase = rawDragPositions.current.get(bedId) ?? bed.position;
      const rawNext = { x: rawBase.x + dx, y: rawBase.y + dy };
      rawDragPositions.current.set(bedId, rawNext);
      const neighbors = placedBeds.filter((item) => item.id !== bedId);
      const snapped = applySnap({ ...bed, position: rawNext }, neighbors, {
        enabled: neighborSnapEnabled,
        threshold: snapThresholdFor(bedDragPointerRef.current),
        gridSpacing: gridSnapEnabled ? GRID_SPACING_CM : undefined
      });
      draft.placeBed(bedId, {
        position: snapped.position,
        rotation: snapped.rotation
      });
    },
    [placedBeds, neighborSnapEnabled, gridSnapEnabled, draft]
  );

  const beginBedDrag = useCallback(
    (bedId: string, pointerType = 'mouse') => {
      resetDragPositions();
      clearBedLongPress();
      bedDragRef.current = { id: bedId, from: currentPlacement(bedId) };
      bedDragPointerRef.current = pointerKind(pointerType);
      if (pointerKind(pointerType) === 'mouse') {
        bedArmedRef.current = true;
        setDraggingBedId(bedId);
        return;
      }
      bedArmedRef.current = false;
      bedLongPressRef.current = setTimeout(() => {
        bedLongPressRef.current = null;
        bedArmedRef.current = true;
        setDraggingBedId(bedId);
      }, BED_LONG_PRESS_MS);
    },
    [resetDragPositions, clearBedLongPress, currentPlacement]
  );

  const moveBedDrag = useCallback(
    (dx: number, dy: number) => {
      const drag = bedDragRef.current;
      if (!drag || !bedArmedRef.current) return;
      moveBed(drag.id, dx, dy);
    },
    [moveBed]
  );

  const endBedDrag = useCallback(() => {
    const drag = bedDragRef.current;
    const wasArmed = bedArmedRef.current;
    clearBedLongPress();
    bedArmedRef.current = false;
    bedDragRef.current = null;
    setDraggingBedId(null);
    if (!drag || !wasArmed) return;
    const { from } = drag;
    const to = currentPlacement(drag.id);
    const positionChanged =
      from.position?.x !== to.position?.x ||
      from.position?.y !== to.position?.y;
    const moved =
      from.position === null ||
      to.position === null ||
      positionChanged ||
      from.rotation !== to.rotation;
    if (moved) {
      history.push({ type: 'move-bed', bedId: drag.id, from, to });
    }
  }, [clearBedLongPress, currentPlacement, history]);

  const rotateBedBy = useCallback(
    (bedId: string, delta: number) => {
      const bed = placedBeds.find((item) => item.id === bedId);
      if (canRotateBed(bed)) draft.rotateBed(bedId, bed.rotation + delta);
    },
    [placedBeds, draft]
  );

  const setSelectedRotation = useCallback(
    (value: number) => {
      const bed = placedBeds.find((item) => item.id === selectedId);
      if (canRotateBed(bed)) draft.rotateBed(bed.id, value);
    },
    [placedBeds, selectedId, draft]
  );

  const placeBed = useCallback(
    (bedId: string) => {
      const from = currentPlacement(bedId);
      resetDragPositions();
      draft.placeBed(bedId, { position: { x: 0, y: 0 }, rotation: 0 });
      setSelectedId(bedId);
      history.push({ type: 'place-bed', bedId, from });
    },
    [draft, resetDragPositions, currentPlacement, history, setSelectedId]
  );

  const unplaceSelected = useCallback(() => {
    if (selectedId) {
      resetDragPositions();
      draft.unplaceBed(selectedId);
      setSelectedId(null);
    }
  }, [selectedId, draft, resetDragPositions, setSelectedId]);

  const save = useCallback(() => {
    const request = buildSaveRequest(
      draft.placements,
      metas,
      greenhouseMetas,
      layout
    );
    if (!request || etag === '') return;
    if (conflicts.blockingMessage) {
      showConflict(conflicts.blockingMessage);
      return;
    }
    void saveLayout(request).then((outcome) => {
      if (outcome.kind !== 'saved') return;
      draft.markSaved();
      history.clear();
    });
  }, [
    draft,
    metas,
    greenhouseMetas,
    layout,
    etag,
    conflicts.blockingMessage,
    saveLayout,
    history,
    showConflict
  ]);

  const toggleMode = useCallback(() => {
    if (mode !== 'position') {
      setMode('position');
      return;
    }
    if (draft.dirty) {
      setDiscardOpen(true);
      return;
    }
    setMode('read');
    setSelectedId(null);
  }, [mode, draft.dirty, setSelectedId]);

  const startPlanting = useCallback(
    (bedId?: string) => {
      setMode('plants');
      if (bedId) setSelectedId(bedId);
    },
    [setSelectedId]
  );

  const stopPlanting = useCallback(() => {
    setMode('read');
  }, []);

  const promptDiscard = useCallback(() => {
    setDiscardOpen(true);
  }, []);

  const confirmDiscard = useCallback(() => {
    resetDragPositions();
    draft.discard();
    history.reset();
    setDiscardOpen(false);
    setMode('read');
    setSelectedId(null);
  }, [draft, resetDragPositions, history, setSelectedId]);

  const discard = useCallback(() => {
    resetDragPositions();
    draft.discard();
    history.reset();
    setSelectedId(null);
  }, [draft, resetDragPositions, history, setSelectedId]);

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
    saving: saver.saving,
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
    moveBed,
    beginBedDrag,
    moveBedDrag,
    endBedDrag,
    draggingBedId,
    rotateBedBy,
    setSelectedRotation,
    placeBed,
    unplaceSelected,
    renameBedInline,
    canUndo: history.canUndo,
    undo: history.undo,
    canRedo: history.canRedo,
    redo: history.redo,
    save
  };
}
