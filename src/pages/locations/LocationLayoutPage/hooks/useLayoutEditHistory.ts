import { useCallback, useEffect, useRef, useState } from 'react';

import type { DraftPlacement } from '../../../../components/beds/layout/utils/layoutTypes';
import type { Point } from '../../../../components/beds/layout/utils/layoutGeometry';
import type { CropGrowthStatus } from '../../../../types/PlantInstance/PlantInstance';
import type {
  CropRemoval,
  UnplacedCrop
} from '../../../../types/PlantInstance/plantPlacementTypes';

import type { CropCorrectionTransition } from './layoutPlantingDraftCorrections';

export interface CropStatusTransition {
  readonly cropId: string;
  readonly from: CropGrowthStatus;
  readonly to: CropGrowthStatus;
}

export const EDIT_ACTIONS = {
  moveCrop: 'move-crop',
  moveCrops: 'move-crops',
  plant: 'plant',
  removeCrop: 'remove-crop',
  placeUnplaced: 'place-unplaced',
  changeCropStatus: 'change-crop-status',
  correctCrops: 'correct-crops',
  moveBed: 'move-bed',
  placeBed: 'place-bed',
  moveGroup: 'move-group'
} as const;

export const KEY_RUNS = {
  move: 'move',
  turn: 'turn'
} as const;

export type KeyRun = (typeof KEY_RUNS)[keyof typeof KEY_RUNS];

export type EditAction =
  | {
      readonly type: typeof EDIT_ACTIONS.moveCrop;
      readonly cropId: string;
      readonly from: Point;
      readonly to: Point;
    }
  | {
      readonly type: typeof EDIT_ACTIONS.moveCrops;
      readonly moves: readonly {
        readonly cropId: string;
        readonly from: Point;
        readonly to: Point;
      }[];
    }
  | {
      readonly type: typeof EDIT_ACTIONS.plant;
      readonly cropIds: readonly string[];
      readonly bedId: string;
    }
  | {
      readonly type: typeof EDIT_ACTIONS.removeCrop;
      readonly bedId: string;
      readonly crops: readonly UnplacedCrop[];
      readonly removal: CropRemoval;
    }
  | {
      readonly type: typeof EDIT_ACTIONS.placeUnplaced;
      readonly placements: readonly UnplacedPlacement[];
    }
  | {
      readonly type: typeof EDIT_ACTIONS.changeCropStatus;
      readonly changes: readonly CropStatusTransition[];
    }
  | {
      readonly type: typeof EDIT_ACTIONS.correctCrops;
      readonly corrections: readonly CropCorrectionTransition[];
    }
  | {
      readonly type: typeof EDIT_ACTIONS.moveBed;
      readonly bedId: string;
      readonly from: DraftPlacement;
      readonly to: DraftPlacement;
      readonly keyRun?: KeyRun;
    }
  | {
      readonly type: typeof EDIT_ACTIONS.placeBed;
      readonly bedId: string;
      readonly from: DraftPlacement;
    }
  | {
      readonly type: typeof EDIT_ACTIONS.moveGroup;
      readonly moves: readonly PlacementMove[];
    };

export interface UnplacedPlacement {
  readonly cropId: string;
  readonly position: Point;
}

export interface PlacementMove {
  readonly id: string;
  readonly from: DraftPlacement;
  readonly to: DraftPlacement;
}

export type RebasePlacement = (
  id: string,
  placement: DraftPlacement
) => DraftPlacement;

export interface HistoryRebase {
  readonly placement: RebasePlacement;
  readonly action: (action: EditAction) => EditAction | null;
}

export const UNCHANGED_PLACEMENT: RebasePlacement = (_id, placement) =>
  placement;

export type RedoHandler = (rebase?: RebasePlacement) => void;

export interface UseLayoutEditHistoryParams {
  readonly onRevert: (action: EditAction) => RedoHandler | void;
  readonly isLocked?: () => boolean;
}

export const NEVER_LOCKED = (): boolean => false;

interface RedoEntry {
  readonly action: EditAction;
  readonly reapply: RedoHandler | undefined;
}

export interface LayoutEditHistory {
  readonly entries: readonly EditAction[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  readonly push: (action: EditAction) => void;
  readonly undo: () => void;
  readonly redo: () => void;
  readonly clear: () => void;
  readonly rebase: (rebase: HistoryRebase) => void;
  readonly reset: () => void;
}

function joinedToKeyRun(
  previous: EditAction | undefined,
  action: EditAction
): EditAction | null {
  const isSameRun =
    previous?.type === EDIT_ACTIONS.moveBed &&
    action.type === EDIT_ACTIONS.moveBed &&
    action.keyRun !== undefined &&
    previous.keyRun === action.keyRun &&
    previous.bedId === action.bedId;
  return isSameRun ? { ...action, from: previous.from } : null;
}

function rebaseRedo(
  { action, reapply }: RedoEntry,
  rebase: HistoryRebase
): readonly RedoEntry[] {
  const rebased = rebase.action(action);
  if (!rebased) return [];
  return [
    {
      action: rebased,
      reapply:
        reapply &&
        ((later = UNCHANGED_PLACEMENT) =>
          reapply((id, placement) =>
            later(id, rebase.placement(id, placement))
          ))
    }
  ];
}

export function useLayoutEditHistory({
  onRevert,
  isLocked = NEVER_LOCKED
}: UseLayoutEditHistoryParams): LayoutEditHistory {
  const onRevertRef = useRef(onRevert);
  useEffect(() => {
    onRevertRef.current = onRevert;
  });

  const [entries, setEntries] = useState<readonly EditAction[]>([]);
  const entriesRef = useRef<readonly EditAction[]>(entries);
  useEffect(() => {
    entriesRef.current = entries;
  });

  const [redoStack, setRedoStack] = useState<readonly RedoEntry[]>([]);
  const redoStackRef = useRef<readonly RedoEntry[]>(redoStack);
  useEffect(() => {
    redoStackRef.current = redoStack;
  });

  const clearRedo = useCallback((): void => {
    if (redoStackRef.current.length === 0) return;
    redoStackRef.current = [];
    setRedoStack(redoStackRef.current);
  }, []);

  const push = useCallback(
    (action: EditAction): void => {
      if (isLocked()) return;
      const stack = entriesRef.current;
      const joined =
        redoStackRef.current.length === 0
          ? joinedToKeyRun(stack.at(-1), action)
          : null;
      entriesRef.current = joined
        ? [...stack.slice(0, -1), joined]
        : [...stack, action];
      setEntries(entriesRef.current);
      clearRedo();
    },
    [clearRedo, isLocked]
  );

  const undo = useCallback((): void => {
    if (isLocked()) return;
    const stack = entriesRef.current;
    const top = stack.at(-1);
    if (top === undefined) return;
    entriesRef.current = stack.slice(0, -1);
    setEntries(entriesRef.current);
    const reapply = onRevertRef.current(top) ?? undefined;
    redoStackRef.current = [...redoStackRef.current, { action: top, reapply }];
    setRedoStack(redoStackRef.current);
  }, [isLocked]);

  const redo = useCallback((): void => {
    if (isLocked()) return;
    const stack = redoStackRef.current;
    const top = stack.at(-1);
    if (top === undefined) return;
    redoStackRef.current = stack.slice(0, -1);
    setRedoStack(redoStackRef.current);
    top.reapply?.();
    entriesRef.current = [...entriesRef.current, top.action];
    setEntries(entriesRef.current);
  }, [isLocked]);

  const clear = useCallback((): void => {
    clearRedo();
    if (entriesRef.current.length === 0) return;
    entriesRef.current = [];
    setEntries(entriesRef.current);
  }, [clearRedo]);

  const rebase = useCallback((change: HistoryRebase): void => {
    entriesRef.current = entriesRef.current.flatMap(
      (action) => change.action(action) ?? []
    );
    setEntries(entriesRef.current);
    redoStackRef.current = redoStackRef.current.flatMap((entry) =>
      rebaseRedo(entry, change)
    );
    setRedoStack(redoStackRef.current);
  }, []);

  return {
    entries,
    canUndo: entries.length > 0,
    canRedo: redoStack.length > 0,
    push,
    undo,
    redo,
    clear,
    rebase,
    reset: clear
  };
}
