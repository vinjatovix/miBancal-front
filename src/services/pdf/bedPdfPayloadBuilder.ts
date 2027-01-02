import { calculateNetAzimuth } from '../../components/beds/layout/utils/cardinalGeometry';
import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../components/beds/layout/utils/layoutTypes';
import { bedFootprint } from '../../shared/utils/bedShape/bedShapeGeometry';
import { footprintContains } from '../../shared/utils/bedShape/footprintContainment';
import { bedArea, measureGarden } from '../../shared/utils/gardenMeasures';
import {
  greenhouseFootprint,
  greenhouseToPlacement
} from '../../shared/utils/greenhouse/greenhousePlacement';
import type { PlantNumbers } from '../../shared/utils/plantNumbers';
import { groupsByHole } from '../../shared/utils/sowingHole/holeSelection';
import { todayCalendarDate } from '../../shared/utils/todayCalendarDate';
import type { BedEnvironment } from '../../types/Bed/Bed';
import type {
  BedPdfExportOptions,
  BedPdfSheetData,
  LocationOverviewItem,
  LocationOverviewPdfData,
  PdfDocumentPayload
} from '../../types/Export/BedPdfExport';
import type { LocationLayoutResponse } from '../../types/Location/LocationLayout';
import type { CropPlacementItem } from '../../types/PlantInstance/plantPlacementTypes';
import { formatPdfFilename } from './bedPdfFilename';
import { consolidateBedSpecies } from './bedPdfSpeciesConsolidator';
import { bedSheetOrientation } from './utils/bedSheetLayout';
import { overviewOrientation } from './utils/overviewLayout';

export interface ExportLocationPdfParams {
  readonly layout: LocationLayoutResponse;
  readonly placedBeds: readonly ResolvedBed[];
  readonly placedGreenhouses: readonly ResolvedGreenhouse[];
  readonly bedDepths: ReadonlyMap<string, number>;
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly plantNumbers: PlantNumbers;
  readonly options: BedPdfExportOptions;
  readonly effectiveNorthAngle: number | null;
}

function toOverviewBed(bed: ResolvedBed): LocationOverviewItem {
  return {
    id: bed.id,
    name: bed.name,
    width: bed.width,
    height: bed.height,
    shape: bed.shape,
    position: bed.position,
    rotation: bed.rotation
  };
}

function toOverviewGreenhouse(
  greenhouse: ResolvedGreenhouse
): LocationOverviewItem {
  return {
    ...greenhouseToPlacement(greenhouse),
    id: greenhouse.id,
    name: greenhouse.name
  };
}

function buildOverview({
  layout,
  placedBeds,
  placedGreenhouses,
  options,
  effectiveNorthAngle
}: ExportLocationPdfParams): LocationOverviewPdfData | null {
  const measures = measureGarden(placedBeds, placedGreenhouses);
  if (!options.includeLocationLayout || measures === null) return null;
  return {
    locationId: layout.location.id,
    locationName: layout.location.name,
    beds: placedBeds.map(toOverviewBed),
    greenhouses: placedGreenhouses.map(toOverviewGreenhouse),
    northAngle: effectiveNorthAngle,
    orientation: overviewOrientation(measures, options),
    measures
  };
}

function environmentOf(
  bed: ResolvedBed,
  { layout, placedGreenhouses }: ExportLocationPdfParams
): BedEnvironment | null {
  const footprint = bedFootprint(bed);
  const isCovered = placedGreenhouses.some((greenhouse) =>
    footprintContains(greenhouseFootprint(greenhouse), footprint)
  );
  if (isCovered) return 'greenhouse';
  const stored = [...layout.placedBeds, ...layout.unplacedBeds].find(
    ({ id }) => id === bed.id
  );
  return stored?.environment ?? null;
}

function buildBedSheet(
  bed: ResolvedBed,
  params: ExportLocationPdfParams,
  today: string
): BedPdfSheetData {
  const { layout, cropsByBed, plantNumbers, effectiveNorthAngle, options } =
    params;
  const crops = cropsByBed.get(bed.id) ?? [];
  const { summary, markers } = consolidateBedSpecies({
    crops,
    plantNumbers,
    today,
    sowsInHoles: groupsByHole(bed)
  });
  return {
    bedId: bed.id,
    bedName: bed.name,
    locationName: layout.location.name,
    widthCm: bed.width,
    heightCm: bed.height,
    shape: bed.shape,
    areaCm2: bedArea(bed),
    depthCm: params.bedDepths.get(bed.id) ?? null,
    bedType: bed.bedType ?? null,
    environment: environmentOf(bed, params),
    northAngle:
      effectiveNorthAngle === null ? null : effectiveNorthAngle - bed.rotation,
    bedAzimuth:
      effectiveNorthAngle === null
        ? null
        : calculateNetAzimuth(effectiveNorthAngle, bed.rotation),
    orientation: bedSheetOrientation(bed.width, bed.height, {
      options,
      speciesCount: summary.length
    }),
    markers,
    speciesSummary: summary,
    isEmpty: crops.length === 0
  };
}

function buildBedSheets(
  params: ExportLocationPdfParams,
  today: string
): readonly BedPdfSheetData[] {
  const { options, placedBeds } = params;
  if (!options.includeBedSheets && !options.includePlantList) return [];
  const selected = new Set(options.selectedBedIds);
  return placedBeds
    .filter((bed) => selected.has(bed.id))
    .map((bed) => buildBedSheet(bed, params, today));
}

export function buildPdfPayload(
  params: ExportLocationPdfParams,
  generationDate: Date = new Date()
): PdfDocumentPayload {
  const { layout, options } = params;
  return {
    filename: formatPdfFilename(layout.location.name, generationDate),
    generationDate,
    locationName: layout.location.name,
    options,
    locationOverview: buildOverview(params),
    bedSheets: buildBedSheets(params, todayCalendarDate(generationDate))
  };
}
