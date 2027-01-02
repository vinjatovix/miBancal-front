import type { GardenMeasures } from '../../../shared/utils/gardenMeasures';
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

export const SCALE_BAR_BLOCK_MM = 14;
export const LIST_TITLE_MM = 6;
export const LIST_ROW_MM = 4.6;

const TITLE_MM = 20;
const COMPASS_MM = 28;
const PANEL_BELOW_COMPASS_MM = 34;
const PANEL_WIDTH_MM = 62;
const PANEL_GAP_MM = 8;
const AREAS_HEIGHT_MM = 22;
const MAX_PANEL_HEIGHT_MM = 64;

export interface OverviewLayout {
  readonly plan: ContentArea;
  readonly areas: ContentArea;
  readonly list: ContentArea;
}

type OverviewOptions = Pick<
  BedPdfExportOptions,
  'showDimensions' | 'showCompass'
>;

function withDimensionGutters(
  area: ContentArea,
  { showDimensions }: OverviewOptions
): ContentArea {
  const left = showDimensions ? DIMENSION_GUTTER_LEFT_MM : 0;
  const bottom = showDimensions ? DIMENSION_GUTTER_BOTTOM_MM : 0;
  return {
    xMm: area.xMm + left,
    yMm: area.yMm,
    widthMm: area.widthMm - left,
    heightMm: area.heightMm - bottom
  };
}

function landscapeLayout(options: OverviewOptions): OverviewLayout {
  const content = getContentArea('landscape');
  const panelX = content.xMm + content.widthMm - PANEL_WIDTH_MM;
  const panelY =
    content.yMm + (options.showCompass ? PANEL_BELOW_COMPASS_MM : TITLE_MM);
  const bottom = content.yMm + content.heightMm;
  const listY = panelY + AREAS_HEIGHT_MM;
  return {
    plan: withDimensionGutters(
      {
        xMm: content.xMm,
        yMm: content.yMm + TITLE_MM,
        widthMm: content.widthMm - PANEL_WIDTH_MM - PANEL_GAP_MM,
        heightMm: content.heightMm - TITLE_MM - SCALE_BAR_BLOCK_MM
      },
      options
    ),
    areas: {
      xMm: panelX,
      yMm: panelY,
      widthMm: PANEL_WIDTH_MM,
      heightMm: AREAS_HEIGHT_MM
    },
    list: {
      xMm: panelX,
      yMm: listY,
      widthMm: PANEL_WIDTH_MM,
      heightMm: bottom - listY
    }
  };
}

function portraitLayout(
  options: OverviewOptions,
  listedCount: number
): OverviewLayout {
  const content = getContentArea('portrait');
  const headerMm = options.showCompass ? COMPASS_MM : TITLE_MM;
  const panelHeight = Math.min(
    MAX_PANEL_HEIGHT_MM,
    Math.max(AREAS_HEIGHT_MM, LIST_TITLE_MM + listedCount * LIST_ROW_MM)
  );
  const panelY = content.yMm + content.heightMm - panelHeight;
  const listX = content.xMm + PANEL_WIDTH_MM + PANEL_GAP_MM;
  return {
    plan: withDimensionGutters(
      {
        xMm: content.xMm,
        yMm: content.yMm + headerMm,
        widthMm: content.widthMm,
        heightMm:
          content.heightMm -
          headerMm -
          SCALE_BAR_BLOCK_MM -
          PANEL_GAP_MM -
          panelHeight
      },
      options
    ),
    areas: {
      xMm: content.xMm,
      yMm: panelY,
      widthMm: PANEL_WIDTH_MM,
      heightMm: panelHeight
    },
    list: {
      xMm: listX,
      yMm: panelY,
      widthMm: content.xMm + content.widthMm - listX,
      heightMm: panelHeight
    }
  };
}

export function panelBelowPlan(
  { areas, list }: OverviewLayout,
  orientation: SheetOrientation,
  topMm: number
): Pick<OverviewLayout, 'areas' | 'list'> {
  if (orientation === 'landscape') return { areas, list };
  const raise = (area: ContentArea): ContentArea => ({
    ...area,
    yMm: topMm,
    heightMm: area.yMm + area.heightMm - topMm
  });
  return { areas: raise(areas), list: raise(list) };
}

export function overviewLayout(
  orientation: SheetOrientation,
  options: OverviewOptions,
  listedCount = 0
): OverviewLayout {
  return orientation === 'landscape'
    ? landscapeLayout(options)
    : portraitLayout(options, listedCount);
}

export function overviewOrientation(
  { widthCm, heightCm }: GardenMeasures,
  options: OverviewOptions
): SheetOrientation {
  const denominatorIn = (orientation: SheetOrientation) =>
    roundDenominator(
      widthCm,
      heightCm,
      overviewLayout(orientation, options).plan
    );
  return denominatorIn('landscape') < denominatorIn('portrait')
    ? 'landscape'
    : 'portrait';
}
