export const SOWING_HOLE_BAR_VARIANTS = {
  bar: 'bar',
  column: 'column'
} as const;

export type SowingHoleBarVariant =
  (typeof SOWING_HOLE_BAR_VARIANTS)[keyof typeof SOWING_HOLE_BAR_VARIANTS];
