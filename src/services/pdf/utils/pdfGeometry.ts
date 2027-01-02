import type { SheetOrientation } from '../../../types/Export/BedPdfExport';

export const A4_SHORT_SIDE_MM = 210;
export const A4_LONG_SIDE_MM = 297;
export const PAGE_MARGIN_MM = 12;
export const MM_PER_CM = 10;

export interface PageSize {
  readonly widthMm: number;
  readonly heightMm: number;
}

export interface ContentArea {
  readonly xMm: number;
  readonly yMm: number;
  readonly widthMm: number;
  readonly heightMm: number;
}

export interface ScaledBox {
  readonly widthMm: number;
  readonly heightMm: number;
  readonly scale: number;
  readonly offsetXMm: number;
  readonly offsetYMm: number;
}

export function getPageSize(orientation: SheetOrientation): PageSize {
  if (orientation === 'landscape') {
    return { widthMm: A4_LONG_SIDE_MM, heightMm: A4_SHORT_SIDE_MM };
  }
  return { widthMm: A4_SHORT_SIDE_MM, heightMm: A4_LONG_SIDE_MM };
}

export function getContentArea(
  orientation: SheetOrientation,
  marginMm: number = PAGE_MARGIN_MM
): ContentArea {
  const page = getPageSize(orientation);
  return {
    xMm: marginMm,
    yMm: marginMm,
    widthMm: page.widthMm - marginMm * 2,
    heightMm: page.heightMm - marginMm * 2
  };
}
