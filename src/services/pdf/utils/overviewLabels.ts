import type { jsPDF } from 'jspdf';

import {
  bedCenter,
  bedFootprint
} from '../../../shared/utils/bedShape/bedShapeGeometry';
import type {
  BoundingBox,
  Footprint,
  Point
} from '../../../shared/utils/bedShape/bedShapeTypes';
import { footprintAabb } from '../../../shared/utils/bedShape/footprintOverlap';
import { footprintContains } from '../../../shared/utils/bedShape/footprintContainment';
import type {
  LocationOverviewItem,
  LocationOverviewPdfData
} from '../../../types/Export/BedPdfExport';
import {
  besideBoxes,
  boxAround,
  boxCenter,
  greenhouseLabelBoxes,
  isFree,
  letterAt,
  type LabelBox,
  type LabelSize
} from './labelPlacement';
import type { RoundScaledBox } from './pdfScale';
import type { ContentArea } from './pdfGeometry';
import { applyTextStyle, capHeightMm } from './pdfText';
import { FONT_SIZE_LABEL_PT } from './pdfTheme';
import { sizeText } from './sizeText';

const LINE_MM = 3.6;
const LABEL_PADDING_MM = 0.8;
const GREENHOUSE_GAP_MM = 1.2;
const OUTLINE_SAMPLE_MM = 1;
const PAGE_TOP_ROOM_MM = 6;

export interface OverviewMapper {
  readonly box: RoundScaledBox;
  toPage(point: Point): Point;
}

export interface NameLabel {
  readonly item: LocationOverviewItem;
  readonly center: Point;
  readonly isVertical: boolean;
}

export interface LetterLabel {
  readonly item: LocationOverviewItem;
  readonly letter: string;
  readonly center: Point;
  readonly leaderTo: Point | null;
}

export interface OverviewLabels {
  readonly names: readonly NameLabel[];
  readonly letters: readonly LetterLabel[];
}

export function createOverviewMapper(
  { bounds }: { readonly bounds: BoundingBox },
  box: RoundScaledBox
): OverviewMapper {
  return {
    box,
    toPage: (point) => ({
      x: box.offsetXMm + (point.x - bounds.minX) * box.scale,
      y: box.offsetYMm + (point.y - bounds.minY) * box.scale
    })
  };
}

function toPageFootprint(
  item: LocationOverviewItem,
  mapper: OverviewMapper
): Footprint {
  const footprint = bedFootprint(item);
  return footprint.type === 'circle'
    ? {
        type: 'circle',
        center: mapper.toPage(footprint.center),
        radius: footprint.radius * mapper.box.scale
      }
    : { type: 'polygon', vertices: footprint.vertices.map(mapper.toPage) };
}

function cornersOf(box: LabelBox): readonly Point[] {
  return [
    { x: box.leftMm, y: box.topMm },
    { x: box.rightMm, y: box.topMm },
    { x: box.rightMm, y: box.bottomMm },
    { x: box.leftMm, y: box.bottomMm }
  ];
}

function fitsInside(footprint: Footprint, box: LabelBox): boolean {
  const corners = cornersOf(box);
  if (footprint.type === 'circle') {
    const { center, radius } = footprint;
    return corners.every(
      ({ x, y }) => Math.hypot(x - center.x, y - center.y) <= radius
    );
  }
  return footprintContains(footprint, { type: 'polygon', vertices: corners });
}

function toLabelBox(footprint: Footprint): LabelBox {
  const { minX, minY, maxX, maxY } = footprintAabb(footprint);
  return { leftMm: minX, topMm: minY, rightMm: maxX, bottomMm: maxY };
}

function nameSize(doc: jsPDF, item: LocationOverviewItem): LabelSize {
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, weight: 'bold' });
  const nameWidth = doc.getTextWidth(item.name);
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT });
  return {
    widthMm:
      Math.max(nameWidth, doc.getTextWidth(sizeText(item))) +
      2 * LABEL_PADDING_MM,
    heightMm: 2 * LINE_MM
  };
}

function letterSize(doc: jsPDF, letter: string): LabelSize {
  applyTextStyle(doc, { sizePt: FONT_SIZE_LABEL_PT, weight: 'bold' });
  return {
    widthMm: doc.getTextWidth(letter),
    heightMm: capHeightMm(FONT_SIZE_LABEL_PT)
  };
}

function withClearance({ widthMm, heightMm }: LabelSize): LabelSize {
  return {
    widthMm: widthMm + LABEL_PADDING_MM,
    heightMm: heightMm + LABEL_PADDING_MM
  };
}

function outlineObstacles(footprint: Footprint): readonly LabelBox[] {
  if (footprint.type === 'circle') return [];
  const { vertices } = footprint;
  return vertices.flatMap((from, index) => {
    const to = vertices[(index + 1) % vertices.length] ?? from;
    const steps = Math.ceil(
      Math.hypot(to.x - from.x, to.y - from.y) / OUTLINE_SAMPLE_MM
    );
    return Array.from({ length: steps }, (_, step) => {
      const ratio = step / steps;
      return boxAround(
        {
          x: from.x + (to.x - from.x) * ratio,
          y: from.y + (to.y - from.y) * ratio
        },
        { widthMm: 0.2, heightMm: 0.2 }
      );
    });
  });
}

function placeName(
  doc: jsPDF,
  item: LocationOverviewItem,
  mapper: OverviewMapper
): NameLabel | null {
  const footprint = toPageFootprint(item, mapper);
  const center = mapper.toPage(bedCenter(item));
  const { widthMm, heightMm } = nameSize(doc, item);
  if (fitsInside(footprint, boxAround(center, { widthMm, heightMm }))) {
    return { item, center, isVertical: false };
  }
  const turned = boxAround(center, { widthMm: heightMm, heightMm: widthMm });
  return fitsInside(footprint, turned)
    ? { item, center, isVertical: true }
    : null;
}

export function placeOverviewLabels(
  doc: jsPDF,
  { beds, greenhouses }: LocationOverviewPdfData,
  mapper: OverviewMapper,
  area: ContentArea
): OverviewLabels {
  const { box } = mapper;
  const page: LabelBox = {
    leftMm: box.offsetXMm,
    topMm: box.offsetYMm - PAGE_TOP_ROOM_MM,
    rightMm: area.xMm + area.widthMm,
    bottomMm: box.offsetYMm + box.heightMm
  };
  const names: NameLabel[] = [];
  const unfit: LocationOverviewItem[] = [];
  const taken: LabelBox[] = [
    ...beds.map((bed) => toLabelBox(toPageFootprint(bed, mapper))),
    ...greenhouses.flatMap((greenhouse) =>
      outlineObstacles(toPageFootprint(greenhouse, mapper))
    )
  ];

  for (const bed of beds) {
    const name = placeName(doc, bed, mapper);
    if (name) names.push(name);
    else unfit.push(bed);
  }

  for (const greenhouse of greenhouses) {
    const outline = toLabelBox(toPageFootprint(greenhouse, mapper));
    const size = nameSize(doc, greenhouse);
    const spot = [
      ...greenhouseLabelBoxes(outline, size, GREENHOUSE_GAP_MM),
      boxAround(boxCenter(outline), size)
    ].find((candidate) => isFree(candidate, taken, page));
    if (spot) {
      taken.push(spot);
      names.push({
        item: greenhouse,
        center: boxCenter(spot),
        isVertical: false
      });
    } else {
      unfit.push(greenhouse);
    }
  }

  const letters = unfit.map((item, index): LetterLabel => {
    const letter = letterAt(index);
    const size = letterSize(doc, letter);
    const footprint = toPageFootprint(item, mapper);
    const center = mapper.toPage(bedCenter(item));
    const inside = boxAround(center, size);
    const isBed = beds.includes(item);
    const isReadableInside = isBed
      ? fitsInside(footprint, inside)
      : isFree(inside, taken, page);
    const around = isBed ? toLabelBox(footprint) : inside;
    const candidates = isReadableInside
      ? []
      : besideBoxes(around, withClearance(size));
    const spot = candidates.find((candidate) => isFree(candidate, taken, page));
    taken.push(spot ?? inside);
    return {
      item,
      letter,
      center: spot ? boxCenter(spot) : center,
      leaderTo: spot && isBed ? center : null
    };
  });

  return { names, letters };
}
