import { useCallback, useEffect, useRef } from 'react';

import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutEditor } from '../useLayoutEditor';

type TrayEditor = Pick<
  LayoutEditor,
  'mode' | 'placeBed' | 'placedBeds' | 'placedGreenhouses'
>;

export interface UseTouchTrayParams {
  readonly editor: TrayEditor;
  readonly changeMode: (mode: LayoutMode) => void;
  readonly placeGreenhouse: (id: string) => void;
  readonly onFitToView: (ids: readonly string[]) => void;
  readonly onPlace: () => void;
}

export interface TouchTray {
  readonly placeBed: (id: string) => void;
  readonly placeGreenhouse: (id: string) => void;
}

export function useTouchTray({
  editor,
  changeMode,
  placeGreenhouse,
  onFitToView,
  onPlace
}: UseTouchTrayParams): TouchTray {
  const { mode, placeBed, placedBeds, placedGreenhouses } = editor;
  const pendingFrameRef = useRef<string | null>(null);

  useEffect(() => {
    const placedIds = [...placedBeds, ...placedGreenhouses].map(({ id }) => id);
    const pending = pendingFrameRef.current;
    if (pending === null || !placedIds.includes(pending)) return;
    pendingFrameRef.current = null;
    onFitToView(placedIds);
  }, [placedBeds, placedGreenhouses, onFitToView]);

  const startPlacing = useCallback(
    (id: string) => {
      onPlace();
      if (mode !== LAYOUT_MODES.position) changeMode(LAYOUT_MODES.position);
      pendingFrameRef.current = id;
    },
    [mode, changeMode, onPlace]
  );

  return {
    placeBed: useCallback(
      (id) => {
        startPlacing(id);
        placeBed(id);
      },
      [startPlacing, placeBed]
    ),
    placeGreenhouse: useCallback(
      (id) => {
        startPlacing(id);
        placeGreenhouse(id);
      },
      [startPlacing, placeGreenhouse]
    )
  };
}
