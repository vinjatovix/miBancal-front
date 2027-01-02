export interface LabelBox {
  readonly leftMm: number;
  readonly topMm: number;
  readonly rightMm: number;
  readonly bottomMm: number;
}

export interface LabelSize {
  readonly widthMm: number;
  readonly heightMm: number;
}

const LETTERS = 26;
const FIRST_LETTER_CODE = 65;
const DIRECTIONS = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: -1 },
  { x: 0, y: 1 },
  { x: 1, y: -1 },
  { x: 1, y: 1 },
  { x: -1, y: -1 },
  { x: -1, y: 1 }
] as const;
const RING_STEP_MM = 1.5;
const RINGS = 12;

export function letterAt(index: number): string {
  const last = String.fromCharCode(FIRST_LETTER_CODE + (index % LETTERS));
  const rest = Math.floor(index / LETTERS);
  return rest === 0 ? last : `${letterAt(rest - 1)}${last}`;
}

export function boxAround(
  center: { readonly x: number; readonly y: number },
  { widthMm, heightMm }: LabelSize
): LabelBox {
  return {
    leftMm: center.x - widthMm / 2,
    rightMm: center.x + widthMm / 2,
    topMm: center.y - heightMm / 2,
    bottomMm: center.y + heightMm / 2
  };
}

export function boxCenter(box: LabelBox): { x: number; y: number } {
  return {
    x: (box.leftMm + box.rightMm) / 2,
    y: (box.topMm + box.bottomMm) / 2
  };
}

function boxesTouch(a: LabelBox, b: LabelBox): boolean {
  return (
    a.leftMm < b.rightMm &&
    b.leftMm < a.rightMm &&
    a.topMm < b.bottomMm &&
    b.topMm < a.bottomMm
  );
}

function isWithin(inner: LabelBox, outer: LabelBox): boolean {
  return (
    inner.leftMm >= outer.leftMm &&
    inner.rightMm <= outer.rightMm &&
    inner.topMm >= outer.topMm &&
    inner.bottomMm <= outer.bottomMm
  );
}

export function isFree(
  box: LabelBox,
  obstacles: readonly LabelBox[],
  page: LabelBox
): boolean {
  return (
    isWithin(box, page) && !obstacles.some((other) => boxesTouch(box, other))
  );
}

export function greenhouseLabelBoxes(
  greenhouse: LabelBox,
  { widthMm, heightMm }: LabelSize,
  gapMm: number
): readonly LabelBox[] {
  const lefts = [
    greenhouse.leftMm + gapMm,
    greenhouse.rightMm - gapMm - widthMm
  ];
  const insideTops = [
    greenhouse.bottomMm - gapMm - heightMm,
    greenhouse.topMm + gapMm
  ];
  const outsideTops = [
    greenhouse.bottomMm + gapMm,
    greenhouse.topMm - gapMm - heightMm
  ];
  const fitsInside =
    widthMm + 2 * gapMm <= greenhouse.rightMm - greenhouse.leftMm &&
    heightMm + 2 * gapMm <= greenhouse.bottomMm - greenhouse.topMm;
  return [...(fitsInside ? insideTops : []), ...outsideTops].flatMap((topMm) =>
    lefts.map((leftMm) => ({
      leftMm,
      topMm,
      rightMm: leftMm + widthMm,
      bottomMm: topMm + heightMm
    }))
  );
}

export function besideBoxes(
  target: LabelBox,
  size: LabelSize
): readonly LabelBox[] {
  const center = boxCenter(target);
  const reachX = (target.rightMm - target.leftMm + size.widthMm) / 2;
  const reachY = (target.bottomMm - target.topMm + size.heightMm) / 2;
  return Array.from({ length: RINGS }, (_, ring) => (ring + 0.5) * RING_STEP_MM)
    .flatMap((gapMm) =>
      DIRECTIONS.map((direction) => ({
        x: center.x + direction.x * (reachX + gapMm),
        y: center.y + direction.y * (reachY + gapMm)
      }))
    )
    .map((point) => boxAround(point, size));
}
