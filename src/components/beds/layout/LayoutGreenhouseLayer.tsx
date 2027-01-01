import { useId, type JSX, type KeyboardEvent, type PointerEvent } from 'react';

import { t } from '../../../i18n/core/t';
import { greenhouseFootprint } from '../../../shared/utils/greenhouse/greenhousePlacement';
import { useGreenhousePointer } from './hooks/useGreenhousePointer';
import { matchesShortcut } from './shortcuts/shortcutMatching';
import { LAYOUT_SHORTCUT_IDS } from './shortcuts/shortcutVocabulary';
import { focusedTurnDirection } from './utils/focusedItemKeys';
import type { ResolvedGreenhouse } from './utils/layoutTypes';

import './layoutGreenhouseLayer.css';

const LABEL_INSET_CM = 10;
const MIN_GRAB_PX = 44;

export interface LayoutGreenhouseLayerProps {
  readonly greenhouses: readonly ResolvedGreenhouse[];
  readonly interactive: boolean;
  readonly selectedId: string | null;
  readonly conflictingIds: readonly string[];
  readonly pxPerCm?: number;
  readonly onSelect?: (id: string) => void;
  readonly onRotate?: (id: string, deltaDegrees: number) => void;
  readonly onDragStart?: (id: string, pointerType: string) => void;
  readonly onDragMove?: (deltaCmX: number, deltaCmY: number) => void;
  readonly onDragEnd?: () => void;
  readonly arePressesLocked?: boolean;
}

export type GreenhouseLayerHandlers = Pick<
  LayoutGreenhouseLayerProps,
  | 'onSelect'
  | 'onRotate'
  | 'onDragStart'
  | 'onDragMove'
  | 'onDragEnd'
  | 'arePressesLocked'
>;

const QUARTER_TURN_DEGREES = 90;

function rotationFor(event: KeyboardEvent): number {
  return matchesShortcut(event, LAYOUT_SHORTCUT_IDS.rotateFocusedGreenhouse)
    ? QUARTER_TURN_DEGREES
    : focusedTurnDirection(event);
}

function outlinePoints(greenhouse: ResolvedGreenhouse): string {
  return greenhouseFootprint(greenhouse)
    .vertices.map((vertex) => `${vertex.x},${vertex.y}`)
    .join(' ');
}

function grabSizeCm(pxPerCm: number): number {
  return pxPerCm > 0 && Number.isFinite(pxPerCm)
    ? MIN_GRAB_PX / pxPerCm
    : MIN_GRAB_PX;
}

function greenhouseClass(selected: boolean, conflict: boolean): string {
  return [
    'layout-greenhouse',
    selected ? 'layout-greenhouse--selected' : '',
    conflict ? 'layout-greenhouse--conflict' : ''
  ]
    .filter(Boolean)
    .join(' ');
}

export default function LayoutGreenhouseLayer({
  greenhouses,
  interactive,
  selectedId,
  conflictingIds,
  pxPerCm = 1,
  onSelect,
  onRotate,
  onDragStart,
  onDragMove,
  onDragEnd,
  arePressesLocked = false
}: LayoutGreenhouseLayerProps): JSX.Element {
  const clipPrefix = useId();
  const grabCm = grabSizeCm(pxPerCm);
  const pointer = useGreenhousePointer({
    pxPerCm,
    isLocked: arePressesLocked,
    onSelect: (id) => onSelect?.(id),
    onDragStart: (id, pointerType) => onDragStart?.(id, pointerType),
    onDragMove: (dx, dy) => onDragMove?.(dx, dy),
    onDragEnd: () => onDragEnd?.()
  });

  const handleKeyDown = (id: string, event: KeyboardEvent<SVGGElement>) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelect?.(id);
      return;
    }
    const delta = rotationFor(event);
    if (delta === 0) return;
    event.preventDefault();
    event.stopPropagation();
    onRotate?.(id, delta);
  };

  const pointerProps = (id: string) =>
    interactive
      ? {
          onPointerDown: (event: PointerEvent<SVGElement>) =>
            pointer.onPointerDown(id, event),
          onPointerMove: pointer.onPointerMove,
          onPointerUp: pointer.onPointerUp,
          onPointerCancel: pointer.onPointerCancel
        }
      : {};

  return (
    <g
      role="graphics-object"
      aria-label={t('bed.layout.greenhouse.layer_label')}
      className={
        interactive ? 'layout-greenhouses' : 'layout-greenhouses--inert'
      }
    >
      {greenhouses.map((greenhouse) => {
        const points = outlinePoints(greenhouse);
        const selected = greenhouse.id === selectedId;
        const { x, y } = greenhouse.position;
        const clipId = `${clipPrefix}-label-${greenhouse.id}`;
        return (
          <g
            key={greenhouse.id}
            className={greenhouseClass(
              selected,
              conflictingIds.includes(greenhouse.id)
            )}
            data-greenhouse-id={greenhouse.id}
          >
            <defs>
              <clipPath id={clipId} clipPathUnits="userSpaceOnUse">
                <rect
                  x={LABEL_INSET_CM}
                  y={0}
                  width={Math.max(0, greenhouse.width - 2 * LABEL_INSET_CM)}
                  height={greenhouse.height}
                />
              </clipPath>
            </defs>
            <polygon className="layout-greenhouse__interior" points={points} />
            <polygon className="layout-greenhouse__wall" points={points} />
            <polygon
              className="layout-greenhouse__wall-hit"
              points={points}
              {...pointerProps(greenhouse.id)}
            >
              {interactive && (
                <title>{t('bed.layout.greenhouse.drag_hint')}</title>
              )}
            </polygon>
            <g
              className="layout-greenhouse__label"
              role="button"
              aria-label={t('bed.layout.greenhouse.label', {
                name: greenhouse.name,
                width: greenhouse.width,
                height: greenhouse.height
              })}
              tabIndex={interactive ? 0 : undefined}
              aria-pressed={interactive ? selected : undefined}
              onKeyDown={
                interactive
                  ? (event) => handleKeyDown(greenhouse.id, event)
                  : undefined
              }
              {...pointerProps(greenhouse.id)}
              transform={`translate(${x} ${y}) rotate(${greenhouse.rotation})`}
            >
              <rect
                className="layout-greenhouse__label-hit"
                width={grabCm}
                height={grabCm}
              />
              <text
                x={LABEL_INSET_CM}
                y={LABEL_INSET_CM}
                dominantBaseline="hanging"
                clipPath={`url(#${clipId})`}
              >
                {greenhouse.name}
              </text>
            </g>
          </g>
        );
      })}
    </g>
  );
}
