import type { CropPresence } from '../../shared/utils/cropPresence';
import type { GardenMeasures } from '../../shared/utils/gardenMeasures';
import type { BedEnvironment, BedType } from '../Bed/Bed';
import type { BedShape } from '../Bed/BedShape';

export interface PdfGridLayer {
  readonly key: string;
  readonly stepCm: number;
}

export interface BedPdfExportOptions {
  readonly includeLocationLayout: boolean;
  readonly includeBedSheets: boolean;
  readonly includePlantList: boolean;
  readonly showDimensions: boolean;
  readonly showCompass: boolean;
  readonly gridLayers: readonly PdfGridLayer[];
  readonly selectedBedIds: readonly string[];
}

export type PresenceCounts = Readonly<Record<CropPresence, number>>;

export interface SpeciesSummaryItem {
  readonly key: string;
  readonly plantId: string;
  readonly commonName: string;
  readonly scientificName: string | null;
  readonly familyName: string | null;
  readonly spacingCm: number;
  readonly counts: PresenceCounts;
}

export interface CropPlanMarker {
  readonly id: string;
  readonly speciesKey: string;
  readonly xCm: number;
  readonly yCm: number;
  readonly spaceRadiusCm: number | null;
  readonly presence: CropPresence;
  readonly count: number;
}

export type SheetOrientation = 'landscape' | 'portrait';

export interface BedPdfSheetData {
  readonly bedId: string;
  readonly bedName: string;
  readonly locationName: string;
  readonly widthCm: number;
  readonly heightCm: number;
  readonly shape: BedShape;
  readonly areaCm2: number;
  readonly depthCm: number | null;
  readonly bedType: BedType | null;
  readonly environment: BedEnvironment | null;
  readonly northAngle: number | null;
  readonly bedAzimuth: number | null;
  readonly orientation: SheetOrientation;
  readonly markers: readonly CropPlanMarker[];
  readonly speciesSummary: readonly SpeciesSummaryItem[];
  readonly isEmpty: boolean;
}

export interface LocationOverviewItem {
  readonly id: string;
  readonly name: string;
  readonly width: number;
  readonly height: number;
  readonly shape: BedShape;
  readonly position: { readonly x: number; readonly y: number };
  readonly rotation: number;
}

export interface LocationOverviewPdfData {
  readonly locationId: string;
  readonly locationName: string;
  readonly beds: readonly LocationOverviewItem[];
  readonly greenhouses: readonly LocationOverviewItem[];
  readonly northAngle: number | null;
  readonly orientation: SheetOrientation;
  readonly measures: GardenMeasures;
}

export interface PdfDocumentPayload {
  readonly filename: string;
  readonly generationDate: Date;
  readonly locationName: string;
  readonly options: BedPdfExportOptions;
  readonly locationOverview: LocationOverviewPdfData | null;
  readonly bedSheets: readonly BedPdfSheetData[];
}
