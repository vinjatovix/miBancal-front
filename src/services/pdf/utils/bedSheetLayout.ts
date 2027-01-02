import type {
  BedPdfExportOptions,
  SheetOrientation
} from '../../../types/Export/BedPdfExport';
import {
  DIMENSION_GUTTER_BOTTOM_MM,
  DIMENSION_GUTTER_LEFT_MM
} from '../renderers/renderBedDimensions';
import { getContentArea, type ContentArea } from './pdfGeometry';
import { roundDenominator } from './pdfScale';

export const SHEET_HEADER_MM = 32;
const SHEET_LEGEND_MM = 26;

export const TABLE_ROW_MM = 9.5;

const TABLE_FRAME_MM = 22;
const EMPTY_NOTICE_MM = 8;
const PLAN_FRACTION = 0.64;
const GRID_LABELS_TOP_MM = 4;
const GRID_LABELS_RIGHT_MM = 8;

export interface SheetContents {
  readonly options: BedPdfExportOptions;
  readonly speciesCount: number;
}

export function bedPlanArea(
  content: ContentArea,
  { options, speciesCount }: SheetContents,
  headerMm: number = SHEET_HEADER_MM
): ContentArea {
  const available = content.heightMm - headerMm;
  const wantedTableMm =
    speciesCount === 0
      ? EMPTY_NOTICE_MM
      : TABLE_FRAME_MM + speciesCount * TABLE_ROW_MM;
  const tableMm =
    options.includePlantList || speciesCount === 0
      ? Math.min(wantedTableMm, available * (1 - PLAN_FRACTION))
      : 0;
  const share = available - tableMm;
  const hasGrid = options.gridLayers.length > 0;
  const left = options.showDimensions ? DIMENSION_GUTTER_LEFT_MM : 0;
  const bottom = options.showDimensions ? DIMENSION_GUTTER_BOTTOM_MM : 0;
  const top = hasGrid ? GRID_LABELS_TOP_MM : 0;
  const right = hasGrid ? GRID_LABELS_RIGHT_MM : 0;
  return {
    xMm: content.xMm + left,
    yMm: content.yMm + headerMm + top,
    widthMm: content.widthMm - left - right,
    heightMm: share - top - bottom - SHEET_LEGEND_MM
  };
}

export function bedSheetOrientation(
  widthCm: number,
  heightCm: number,
  contents: SheetContents
): SheetOrientation {
  if (!contents.options.includeBedSheets) return 'portrait';
  const denominatorIn = (orientation: SheetOrientation) =>
    roundDenominator(
      widthCm,
      heightCm,
      bedPlanArea(getContentArea(orientation), contents)
    );
  return denominatorIn('landscape') < denominatorIn('portrait')
    ? 'landscape'
    : 'portrait';
}
