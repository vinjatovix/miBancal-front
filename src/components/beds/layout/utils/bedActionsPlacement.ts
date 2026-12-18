import type { BoundingBox } from './layoutGeometry';

export const BED_ACTIONS_GAP_PX = 8;
export const BED_ACTIONS_MARGIN_PX = 8;
export const BED_ACTIONS_TRIGGER_PX = 32;
const MENU_OFFSET_PX = 4;

interface Size {
  readonly width: number;
  readonly height: number;
}

interface ScreenPoint {
  readonly x: number;
  readonly y: number;
}

function clampInside(value: number, size: number, available: number): number {
  const max = available - BED_ACTIONS_MARGIN_PX - size;
  return Math.max(BED_ACTIONS_MARGIN_PX, Math.min(value, max));
}

export function placeBedActionsTrigger(
  bedBox: BoundingBox,
  container: Size
): ScreenPoint {
  return {
    x: clampInside(
      bedBox.maxX + BED_ACTIONS_GAP_PX,
      BED_ACTIONS_TRIGGER_PX,
      container.width
    ),
    y: clampInside(bedBox.minY, BED_ACTIONS_TRIGGER_PX, container.height)
  };
}

function menuTop(
  trigger: ScreenPoint,
  height: number,
  container: Size
): number {
  const below = trigger.y + BED_ACTIONS_TRIGGER_PX + MENU_OFFSET_PX;
  if (below + height <= container.height - BED_ACTIONS_MARGIN_PX) return below;
  const above = trigger.y - MENU_OFFSET_PX - height;
  if (above >= BED_ACTIONS_MARGIN_PX) return above;
  return clampInside(below, height, container.height);
}

export function placeBedActionsMenu(
  trigger: ScreenPoint,
  menu: Size,
  container: Size
): ScreenPoint & { readonly maxHeight: number } {
  const maxHeight = container.height - 2 * BED_ACTIONS_MARGIN_PX;
  const height = Math.min(menu.height, maxHeight);
  return {
    x: clampInside(
      trigger.x + BED_ACTIONS_TRIGGER_PX - menu.width,
      menu.width,
      container.width
    ),
    y: menuTop(trigger, height, container),
    maxHeight
  };
}
