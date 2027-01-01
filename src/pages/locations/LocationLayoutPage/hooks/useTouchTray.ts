import { useCallback, useEffect, useRef, useState } from 'react';

import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { LayoutEditor } from './useLayoutEditor';

const TRAY_STATES = {
  closed: 'closed',
  open: 'open',
  dismissed: 'dismissed'
} as const;

type TrayState = (typeof TRAY_STATES)[keyof typeof TRAY_STATES];

type TrayEditor = Pick<
  LayoutEditor,
  'mode' | 'placeBed' | 'placedBeds' | 'placedGreenhouses'
>;

export interface UseTouchTrayParams {
  readonly editor: TrayEditor;
  readonly changeMode: (mode: LayoutMode) => void;
  readonly placeGreenhouse: (id: string) => void;
  readonly onFitToView: (ids: readonly string[]) => void;
}

export interface TouchTray {
  readonly isOpen: boolean;
  readonly wasDismissed: boolean;
  readonly open: () => void;
  readonly close: () => void;
  readonly dismiss: () => void;
  readonly placeBed: (id: string) => void;
  readonly placeGreenhouse: (id: string) => void;
}

export function useTouchTray({
  editor,
  changeMode,
  placeGreenhouse,
  onFitToView
}: UseTouchTrayParams): TouchTray {
  const { mode, placeBed, placedBeds, placedGreenhouses } = editor;
  const [state, setState] = useState<TrayState>(TRAY_STATES.closed);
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
      setState(TRAY_STATES.closed);
      if (mode !== LAYOUT_MODES.position) changeMode(LAYOUT_MODES.position);
      pendingFrameRef.current = id;
    },
    [mode, changeMode]
  );

  return {
    isOpen: state === TRAY_STATES.open,
    wasDismissed: state === TRAY_STATES.dismissed,
    open: useCallback(() => setState(TRAY_STATES.open), []),
    close: useCallback(() => setState(TRAY_STATES.closed), []),
    dismiss: useCallback(() => setState(TRAY_STATES.dismissed), []),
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
