import { ZOOM_FACTOR } from '../../visualizer/hooks/useBedViewport';

export const WHEEL_MOTIONS = {
  pan: 'pan',
  zoom: 'zoom'
} as const;

export type WheelMotion =
  | {
      readonly kind: typeof WHEEL_MOTIONS.pan;
      readonly dx: number;
      readonly dy: number;
    }
  | { readonly kind: typeof WHEEL_MOTIONS.zoom; readonly factor: number };

export type WheelInput = Pick<
  WheelEvent,
  'deltaX' | 'deltaY' | 'deltaMode' | 'shiftKey' | 'ctrlKey' | 'metaKey'
>;

const LINE_HEIGHT_PX = 40;
const PINCH_ZOOM_RATE = 0.01;
const COMMAND_ZOOM_RATE = 0.002;

function pixelsPerUnit(deltaMode: number, pageHeightPx: number): number {
  if (deltaMode === WheelEvent.DOM_DELTA_LINE) return LINE_HEIGHT_PX;
  return deltaMode === WheelEvent.DOM_DELTA_PAGE ? pageHeightPx : 1;
}

function zoomFactor(deltaPx: number, rate: number): number {
  const factor = Math.exp(-deltaPx * rate);
  return Math.min(ZOOM_FACTOR, Math.max(1 / ZOOM_FACTOR, factor));
}

export function wheelMotion(
  event: WheelInput,
  pageHeightPx: number
): WheelMotion {
  const unit = pixelsPerUnit(event.deltaMode, pageHeightPx);
  const x = event.deltaX * unit;
  const y = event.deltaY * unit;
  if (event.ctrlKey || event.metaKey) {
    const rate = event.ctrlKey ? PINCH_ZOOM_RATE : COMMAND_ZOOM_RATE;
    return { kind: WHEEL_MOTIONS.zoom, factor: zoomFactor(y, rate) };
  }
  if (event.shiftKey) {
    const sideways = Math.abs(x) > Math.abs(y) ? x : y;
    return { kind: WHEEL_MOTIONS.pan, dx: 0 - sideways, dy: 0 };
  }
  return { kind: WHEEL_MOTIONS.pan, dx: 0 - x, dy: 0 - y };
}
