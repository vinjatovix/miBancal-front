import { MM_PER_CM, type ContentArea, type ScaledBox } from './pdfGeometry';

const STEPS_BELOW_TEN = [1, 2, 5] as const;
const STEPS_FROM_TEN = [1, 2, 2.5, 5] as const;
const DECADES_FROM_TEN = [10, 100, 1000, 10_000] as const;

const ROUND_DENOMINATORS: readonly number[] = [
  ...STEPS_BELOW_TEN,
  ...DECADES_FROM_TEN.flatMap((decade) =>
    STEPS_FROM_TEN.map((step) => step * decade)
  )
];
const SMALLEST_SCALE = ROUND_DENOMINATORS.at(-1) ?? 1;
const ROUNDING_MM = 1e-6;

export interface RoundScaledBox extends ScaledBox {
  readonly denominator: number;
}

export type DrawingSize = Pick<ContentArea, 'widthMm' | 'heightMm'>;

export function roundDenominator(
  widthCm: number,
  heightCm: number,
  size: DrawingSize
): number {
  return (
    ROUND_DENOMINATORS.find(
      (denominator) =>
        (widthCm * MM_PER_CM) / denominator <= size.widthMm + ROUNDING_MM &&
        (heightCm * MM_PER_CM) / denominator <= size.heightMm + ROUNDING_MM
    ) ?? SMALLEST_SCALE
  );
}

export function fitRoundScale(
  widthCm: number,
  heightCm: number,
  area: ContentArea
): RoundScaledBox {
  const denominator = roundDenominator(widthCm, heightCm, area);
  const scale = MM_PER_CM / denominator;
  const widthMm = widthCm * scale;
  return {
    denominator,
    scale,
    widthMm,
    heightMm: heightCm * scale,
    offsetXMm: area.xMm + (area.widthMm - widthMm) / 2,
    offsetYMm: area.yMm
  };
}
