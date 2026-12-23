export const POINTER_KINDS = {
  mouse: 'mouse',
  touch: 'touch'
} as const;

export type PointerKind = (typeof POINTER_KINDS)[keyof typeof POINTER_KINDS];

export const MOUSE_MOVE_THRESHOLD_PX = 4;
export const TOUCH_MOVE_THRESHOLD_PX = 12;

export function pointerKind(pointerType: string): PointerKind {
  return pointerType === POINTER_KINDS.mouse
    ? POINTER_KINDS.mouse
    : POINTER_KINDS.touch;
}

export function moveThresholdPx(kind: PointerKind): number {
  return kind === POINTER_KINDS.mouse
    ? MOUSE_MOVE_THRESHOLD_PX
    : TOUCH_MOVE_THRESHOLD_PX;
}

export function moveThresholdForPointerType(pointerType: string): number {
  return moveThresholdPx(pointerKind(pointerType));
}
