import { screen, within } from '@testing-library/react';

import type { LocationLayoutResponse } from '../../src/types/Location/LocationLayout';
import { GARDEN_IDS } from '../fixtures/locations/buildInteractionGarden';
import { buildUnplacedGarden } from '../fixtures/locations/buildUnplacedGarden';
import { layoutCanvas } from './layoutCursorPreviewPage';
import {
  moveTo,
  namedButton,
  openInteractionPage,
  press,
  release,
  showUnplacedCrops
} from './layoutInteractionPage';

export const BED_NAMES = {
  ground: 'Suelo',
  second: 'Arriate',
  seedbed: 'Semillero'
} as const;

export type BedName = (typeof BED_NAMES)[keyof typeof BED_NAMES];

export const PATTERN_NAMES = {
  individual: 'Individual',
  singleRow: 'Hilera simple',
  doubleRow: 'Doble hilera'
} as const;

type PatternName = (typeof PATTERN_NAMES)[keyof typeof PATTERN_NAMES];

type Page = Awaited<ReturnType<typeof openInteractionPage>>;

export const PRESSED = 'aria-pressed';

export const FULL_STROKE = {
  from: { x: 20, y: 50 },
  to: { x: 380, y: 50 }
} as const;

export const PARTIAL_STROKE = {
  from: { x: 20, y: 50 },
  to: { x: 150, y: 50 }
} as const;

type Stroke = {
  readonly [End in keyof typeof FULL_STROKE]: {
    readonly x: number;
    readonly y: number;
  };
};

function unplacedGroup(bed: BedName) {
  return within(screen.getByRole('group', { name: bed }));
}

export function placementHint(): string | null {
  return screen.queryByText(/^Traza en /)?.textContent ?? null;
}

function selectButtons(bed: BedName): readonly HTMLElement[] {
  return unplacedGroup(bed).getAllByRole('button', {
    name: /^Seleccionar (?!todos)/
  });
}

export function unplacedCount(bed: BedName = BED_NAMES.ground): number {
  return screen.queryByRole('group', { name: bed })
    ? selectButtons(bed).length
    : 0;
}

export function markedCount(bed: BedName = BED_NAMES.ground): number {
  return screen.queryByRole('group', { name: bed })
    ? selectButtons(bed).filter(
        (button) => button.getAttribute(PRESSED) === 'true'
      ).length
    : 0;
}

export async function markUnplaced(
  { user }: Pick<Page, 'user'>,
  bed: BedName = BED_NAMES.ground,
  count = Infinity
): Promise<void> {
  await showUnplacedCrops(user);
  for (const button of selectButtons(bed).slice(0, count)) {
    await user.click(button);
  }
}

export async function startPlacing({
  user
}: Pick<Page, 'user'>): Promise<void> {
  const start = screen.queryByRole('button', { name: /^Colocar \d+ en / });
  if (start) await user.click(start);
}

export async function openGarden(
  layout: LocationLayoutResponse = buildUnplacedGarden()
): Promise<Page> {
  const page = await openInteractionPage({ layout, bedId: GARDEN_IDS.ground });
  await showUnplacedCrops(page.user);
  return page;
}

export async function openMarked({
  layout,
  bed = BED_NAMES.ground,
  count,
  pattern = PATTERN_NAMES.singleRow
}: {
  readonly layout?: LocationLayoutResponse;
  readonly bed?: BedName;
  readonly count?: number;
  readonly pattern?: PatternName;
} = {}): Promise<Page> {
  const page = await openGarden(layout);
  await markUnplaced(page, bed, count);
  await startPlacing(page);
  if (bed !== BED_NAMES.seedbed) await page.user.click(namedButton(pattern));
  return page;
}

export function beginStroke({ from, to }: Stroke): void {
  press(from);
  moveTo(to);
}

export function drawStroke(stroke: Stroke): void {
  beginStroke(stroke);
  release(stroke.to);
}

export interface PreviewCircle {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

function previewCircles(status: 'is-valid' | 'is-omitted') {
  const circles = layoutCanvas().querySelectorAll(
    `.${status} .bed-brush-preview-layer__vital-circle`
  );
  return [...circles].map((circle): PreviewCircle => ({
    x: Number(circle.getAttribute('cx')),
    y: Number(circle.getAttribute('cy')),
    radius: Number(circle.getAttribute('r'))
  }));
}

export function freePreview(): readonly PreviewCircle[] {
  return previewCircles('is-valid');
}

export function conflictPreview(): readonly PreviewCircle[] {
  return previewCircles('is-omitted');
}

export function isStroking(): boolean {
  return (
    screen
      .queryByRole('button', { name: PATTERN_NAMES.doubleRow })
      ?.matches(':disabled') ?? false
  );
}

export function undoButton(): HTMLElement {
  return namedButton('Deshacer');
}

export function redoButton(): HTMLElement {
  return namedButton('Rehacer');
}
