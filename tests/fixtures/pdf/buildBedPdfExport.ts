import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../src/components/beds/layout/utils/layoutTypes';
import {
  buildPdfPayload,
  type ExportLocationPdfParams
} from '../../../src/services/pdf/bedPdfPayloadBuilder';
import type {
  BedPdfExportOptions,
  BedPdfSheetData,
  LocationOverviewPdfData,
  SpeciesSummaryItem
} from '../../../src/types/Export/BedPdfExport';
import type { LocationLayoutResponse } from '../../../src/types/Location/LocationLayout';
import {
  buildLocationLayout,
  buildLocationLayoutSummary
} from '../locations/buildLocationLayout';

export function buildBedPdfExportOptions(
  overrides: Partial<BedPdfExportOptions> = {}
): BedPdfExportOptions {
  return {
    includeLocationLayout: true,
    includeBedSheets: true,
    includePlantList: true,
    showDimensions: true,
    showCompass: true,
    gridLayers: [{ key: 'sfg', stepCm: 30 }],
    selectedBedIds: ['bed-1'],
    ...overrides
  };
}

export function buildResolvedBed(
  overrides: Partial<ResolvedBed> = {}
): ResolvedBed {
  return {
    id: 'bed-1',
    name: 'Bancal Sur',
    width: 400,
    height: 200,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0,
    ...overrides
  };
}

export function buildPdfLocationLayout(): LocationLayoutResponse {
  return buildLocationLayout({
    location: buildLocationLayoutSummary({
      id: 'loc-1',
      name: 'Huerto Norte',
      northAngle: 0,
      width: 1000,
      height: 800
    }),
    placedBeds: [],
    unplacedBeds: []
  });
}

export function buildExportLocationPdfParams(
  overrides: Partial<ExportLocationPdfParams> = {}
): ExportLocationPdfParams {
  return {
    layout: buildPdfLocationLayout(),
    placedBeds: [buildResolvedBed()],
    placedGreenhouses: [],
    bedDepths: new Map(),
    plantNumbers: new Map(),
    cropsByBed: new Map(),
    options: buildBedPdfExportOptions(),
    effectiveNorthAngle: 0,
    ...overrides
  };
}

export const PDF_DAY = new Date(2027, 0, 2, 10);

export function buildResolvedGreenhouse(
  overrides: Partial<ResolvedGreenhouse> = {}
): ResolvedGreenhouse {
  return {
    id: 'greenhouse-1',
    name: 'Invernadero',
    width: 300,
    height: 250,
    position: { x: 500, y: 0 },
    rotation: 0,
    ...overrides
  };
}

export function buildBedSheetData(
  overrides: Partial<ExportLocationPdfParams> = {}
): BedPdfSheetData {
  return buildPdfPayload(buildExportLocationPdfParams(overrides), PDF_DAY)
    .bedSheets[0];
}

export function buildOverviewData(
  overrides: Partial<ExportLocationPdfParams> = {}
): LocationOverviewPdfData {
  const overview = buildPdfPayload(
    buildExportLocationPdfParams(overrides),
    PDF_DAY
  ).locationOverview;
  if (overview === null) throw new Error('no-overview-in-fixture');
  return overview;
}

export function buildSpeciesSummary(
  overrides: Partial<SpeciesSummaryItem> = {}
): SpeciesSummaryItem {
  return {
    key: '1',
    plantId: 'tomato',
    commonName: 'Tomate',
    scientificName: 'Solanum lycopersicum',
    familyName: 'Solanáceas',
    spacingCm: 50,
    counts: { planted: 4, planned: 0, toRemove: 0 },
    ...overrides
  };
}
