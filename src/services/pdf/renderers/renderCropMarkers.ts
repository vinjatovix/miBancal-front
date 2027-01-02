import type { jsPDF } from 'jspdf';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/gardenPdf';
import { geometryForShape } from '../../../shared/utils/bedShape/bedShapeGeometry';
import type { ShapedBedSize } from '../../../shared/utils/bedShape/bedShapeTypes';
import {
  CROP_PRESENCES,
  type CropPresence
} from '../../../shared/utils/cropPresence';
import type { CropPlanMarker } from '../../../types/Export/BedPdfExport';
import type { ScaledBox } from '../utils/pdfGeometry';
import { applyTextStyle, drawCenteredText } from '../utils/pdfText';
import {
  FONT_SIZE_LABEL_PT,
  LINE_WEIGHT_MARKER_MM,
  PDF_INK,
  PDF_INK_MUTED,
  PDF_PAPER
} from '../utils/pdfTheme';

const BADGE_RADIUS_MM = 2.4;
const MIN_BADGE_RADIUS_MM = 1.5;
const COUNT_LINE_MM = 2.2;
const COUNT_SIZE_PT = 6;
const SAME_SPOT_MM = 0.1;
const CROSS_REACH = 1.45;
const CROSS_WEIGHT_MM = 0.6;
const SPACE_DASH_MM = [0.5, 0.5];
const PLANNED_DASH_MM = [0.8, 0.6];
const LEGEND_TEXT_GAP_MM = 1.8;
const LEGEND_ITEM_GAP_MM = 8;

interface PagePoint {
  readonly x: number;
  readonly y: number;
}

interface PlacedMarker {
  readonly marker: CropPlanMarker;
  readonly center: PagePoint;
}

function keepInside(
  point: PagePoint,
  reachMm: number,
  box: ScaledBox,
  bed: ShapedBedSize
): PagePoint {
  const middle = {
    x: box.offsetXMm + box.widthMm / 2,
    y: box.offsetYMm + box.heightMm / 2
  };
  const outline = geometryForShape(bed.shape).outline(bed);
  const dx = point.x - middle.x;
  const dy = point.y - middle.y;
  if (outline.type === 'circle') {
    const distance = Math.hypot(dx, dy);
    const limit = Math.max(0, outline.r * box.scale - reachMm);
    const ratio = distance > limit ? limit / distance : 1;
    return { x: middle.x + dx * ratio, y: middle.y + dy * ratio };
  }
  const limitX = Math.max(0, box.widthMm / 2 - reachMm);
  const limitY = Math.max(0, box.heightMm / 2 - reachMm);
  return {
    x: middle.x + Math.max(-limitX, Math.min(limitX, dx)),
    y: middle.y + Math.max(-limitY, Math.min(limitY, dy))
  };
}

function placeMarkers(
  markers: readonly CropPlanMarker[],
  box: ScaledBox
): readonly PlacedMarker[] {
  const isFinished = ({ presence }: CropPlanMarker) =>
    presence === CROP_PRESENCES.toRemove;
  return [
    ...markers.filter(isFinished),
    ...markers.filter((marker) => !isFinished(marker))
  ].map((marker) => ({
    marker,
    center: {
      x: box.offsetXMm + marker.xCm * box.scale,
      y: box.offsetYMm + marker.yCm * box.scale
    }
  }));
}

function closestGapMm(
  markers: readonly CropPlanMarker[],
  scale: number
): number {
  const distances = markers.flatMap((one, index) =>
    markers
      .slice(index + 1)
      .map((other) => Math.hypot(one.xCm - other.xCm, one.yCm - other.yCm))
      .filter((distance) => distance * scale > SAME_SPOT_MM)
  );
  return (
    distances.reduce((least, one) => Math.min(least, one), Infinity) * scale
  );
}

interface BadgeStyle {
  readonly radiusMm: number;
  readonly showsSeedCount: boolean;
}

function badgeStyleFor(
  markers: readonly CropPlanMarker[],
  scale: number
): BadgeStyle {
  const gapMm = closestGapMm(markers, scale);
  const showsSeedCount =
    markers.some(({ count }) => count > 1) &&
    gapMm >= 2 * MIN_BADGE_RADIUS_MM + COUNT_LINE_MM;
  const roomMm = showsSeedCount ? gapMm - COUNT_LINE_MM : gapMm;
  return {
    radiusMm: Math.min(
      BADGE_RADIUS_MM,
      Math.max(MIN_BADGE_RADIUS_MM, roomMm / 2)
    ),
    showsSeedCount
  };
}

export function hidesSeedCounts(
  markers: readonly CropPlanMarker[],
  scale: number
): boolean {
  return (
    markers.some(({ count }) => count > 1) &&
    !badgeStyleFor(markers, scale).showsSeedCount
  );
}

function clipToBed(doc: jsPDF, box: ScaledBox, bed: ShapedBedSize): void {
  const outline = geometryForShape(bed.shape).outline(bed);
  if (outline.type === 'circle') {
    doc.circle(
      box.offsetXMm + outline.cx * box.scale,
      box.offsetYMm + outline.cy * box.scale,
      outline.r * box.scale,
      null
    );
  } else {
    doc.rect(box.offsetXMm, box.offsetYMm, box.widthMm, box.heightMm, null);
  }
  doc.clip();
  doc.discardPath();
}

function drawBadge(
  doc: jsPDF,
  presence: CropPresence,
  { x, y }: PagePoint,
  radiusMm: number
): void {
  doc.setDrawColor(...PDF_INK);
  if (presence === CROP_PRESENCES.toRemove) {
    const reach = radiusMm * CROSS_REACH;
    doc.setLineWidth(CROSS_WEIGHT_MM);
    doc.line(x - reach, y - reach, x + reach, y + reach);
    doc.line(x - reach, y + reach, x + reach, y - reach);
  }
  doc.setFillColor(...PDF_PAPER);
  doc.setLineWidth(LINE_WEIGHT_MARKER_MM);
  doc.setLineDashPattern(
    presence === CROP_PRESENCES.planned ? PLANNED_DASH_MM : [],
    0
  );
  doc.circle(x, y, radiusMm, 'FD');
  doc.setLineDashPattern([], 0);
}

export function renderCropMarkers(
  doc: jsPDF,
  markers: readonly CropPlanMarker[],
  box: ScaledBox,
  bed: ShapedBedSize
): void {
  const placed = placeMarkers(markers, box);

  doc.saveGraphicsState();
  clipToBed(doc, box, bed);
  doc.setDrawColor(...PDF_INK_MUTED);
  doc.setLineWidth(LINE_WEIGHT_MARKER_MM);
  doc.setLineDashPattern(SPACE_DASH_MM, 0);
  for (const { marker, center } of placed) {
    const spaceMm = (marker.spaceRadiusCm ?? 0) * box.scale;
    if (spaceMm > BADGE_RADIUS_MM) {
      doc.circle(center.x, center.y, spaceMm, 'S');
    }
  }
  doc.restoreGraphicsState();

  const { radiusMm, showsSeedCount } = badgeStyleFor(markers, box.scale);
  const sizePt = (FONT_SIZE_LABEL_PT * radiusMm) / BADGE_RADIUS_MM;
  for (const { marker, center: plantedAt } of placed) {
    const isFinished = marker.presence === CROP_PRESENCES.toRemove;
    const center = keepInside(
      plantedAt,
      isFinished ? radiusMm * CROSS_REACH : radiusMm,
      box,
      bed
    );
    drawBadge(doc, marker.presence, center, radiusMm);
    applyTextStyle(doc, { sizePt, weight: 'bold' });
    drawCenteredText(doc, marker.speciesKey, { ...center, sizePt });
    if (showsSeedCount && marker.count > 1) {
      applyTextStyle(doc, { sizePt: COUNT_SIZE_PT });
      drawCenteredText(doc, `×${marker.count}`, {
        x: center.x,
        y: center.y + radiusMm + COUNT_LINE_MM / 2,
        sizePt: COUNT_SIZE_PT
      });
    }
  }
}

export function renderPresenceLegend(
  doc: jsPDF,
  markers: readonly CropPlanMarker[],
  origin: PagePoint
): void {
  const shown = new Set(markers.map(({ presence }) => presence));
  let x = origin.x + BADGE_RADIUS_MM * CROSS_REACH;
  for (const presence of Object.values(CROP_PRESENCES)) {
    if (!shown.has(presence)) continue;
    drawBadge(doc, presence, { x, y: origin.y }, BADGE_RADIUS_MM);
    applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT });
    const label = t(`gardenPdf.presenceValues.${presence}`);
    const textX = x + BADGE_RADIUS_MM * CROSS_REACH + LEGEND_TEXT_GAP_MM;
    doc.text(label, textX, origin.y + 1);
    x = textX + doc.getTextWidth(label) + LEGEND_ITEM_GAP_MM;
  }
}
