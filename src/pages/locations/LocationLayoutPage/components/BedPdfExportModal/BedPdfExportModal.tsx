import { useCallback, type JSX } from 'react';

import { t } from '../../../../../i18n/core/t';
import type { I18nKey } from '../../../../../i18n/core/types';
import '../../../../../i18n/messages/gardenPdf';
import {
  PdfExportCheckbox,
  PdfExportModalShell,
  PdfExportSection,
  usePdfExportRunner,
  type PdfExportModalLabels
} from '../../../../../shared/components/PdfExport';
import { exportLocationLayoutToPdf } from '../../../../../services/pdf/bedPdfExport.service';
import type {
  ResolvedBed,
  ResolvedGreenhouse
} from '../../../../../components/beds/layout/utils/layoutTypes';
import {
  BED_GRID_LAYERS,
  type ActiveGridLayers
} from '../../../../../components/beds/visualizer/utils/bedGridConfig';
import type { PlantNumbers } from '../../../../../shared/utils/plantNumbers';
import type { LocationLayoutResponse } from '../../../../../types/Location/LocationLayout';
import type { CropPlacementItem } from '../../../../../types/PlantInstance/plantPlacementTypes';
import { useBedDepths } from '../../hooks/useBedDepths';
import BedSelectorList from './BedSelectorList';
import {
  useBedPdfExportOptions,
  type BedPdfExportFlag
} from './useBedPdfExportOptions';

import './BedPdfExportModal.css';

const LABELS: PdfExportModalLabels = {
  title: 'bed.export.modal_title',
  subtitle: 'bed.export.modal_subtitle',
  cancel: 'bed.export.action_cancel',
  download: 'bed.export.action_download',
  generating: 'bed.export.generating'
};

export interface BedPdfExportModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly layout: LocationLayoutResponse;
  readonly placedBeds: readonly ResolvedBed[];
  readonly placedGreenhouses: readonly ResolvedGreenhouse[];
  readonly cropsByBed: ReadonlyMap<string, readonly CropPlacementItem[]>;
  readonly plantNumbers: PlantNumbers;
  readonly effectiveNorthAngle: number | null;
  readonly activeGridLayers: ActiveGridLayers;
}

const CONTENT_FLAGS: ReadonlyArray<{
  flag: BedPdfExportFlag;
  labelKey: I18nKey;
}> = [
  {
    flag: 'includeLocationLayout',
    labelKey: 'bed.export.option_location_layout'
  },
  { flag: 'includeBedSheets', labelKey: 'bed.export.option_bed_sheets' },
  { flag: 'includePlantList', labelKey: 'bed.export.option_plant_list' }
];

const LAYER_FLAGS: ReadonlyArray<{
  flag: BedPdfExportFlag;
  labelKey: I18nKey;
}> = [
  { flag: 'showDimensions', labelKey: 'bed.export.layer_dimensions' },
  { flag: 'showCompass', labelKey: 'bed.export.layer_compass' }
];

export default function BedPdfExportModal({
  isOpen,
  onClose,
  layout,
  placedBeds,
  placedGreenhouses,
  cropsByBed,
  plantNumbers,
  effectiveNorthAngle,
  activeGridLayers
}: BedPdfExportModalProps): JSX.Element {
  const {
    options,
    canDownload,
    toggleFlag,
    toggleGrid,
    toggleBed,
    selectAllBeds,
    deselectAllBeds
  } = useBedPdfExportOptions(placedBeds, isOpen, activeGridLayers);
  const { depths: bedDepths, isPending: areDepthsPending } = useBedDepths(
    layout.location.id,
    isOpen
  );
  const { isBusy, showSpinner, run } = usePdfExportRunner();

  const handleDownload = useCallback(
    () =>
      run(
        () =>
          exportLocationLayoutToPdf({
            layout,
            placedBeds,
            placedGreenhouses,
            bedDepths,
            cropsByBed,
            plantNumbers,
            options,
            effectiveNorthAngle
          }),
        {
          successMessage: t('bed.export.toast_success'),
          errorMessage: t('bed.export.toast_error'),
          errorSection: 'bed-pdf-export',
          onSuccess: onClose
        }
      ),
    [
      bedDepths,
      cropsByBed,
      effectiveNorthAngle,
      layout,
      onClose,
      options,
      placedBeds,
      placedGreenhouses,
      plantNumbers,
      run
    ]
  );

  return (
    <PdfExportModalShell
      isOpen={isOpen}
      onClose={onClose}
      labels={LABELS}
      canDownload={canDownload && !areDepthsPending}
      isBusy={isBusy}
      showSpinner={showSpinner}
      onDownload={() => void handleDownload()}
    >
      <PdfExportSection titleKey="bed.export.section_content" divided>
        {CONTENT_FLAGS.map((entry) => (
          <PdfExportCheckbox
            key={entry.flag}
            labelKey={entry.labelKey}
            checked={options[entry.flag]}
            disabled={isBusy}
            onChange={() => toggleFlag(entry.flag)}
          />
        ))}
      </PdfExportSection>

      <PdfExportSection titleKey="bed.export.section_layers" divided>
        {LAYER_FLAGS.map((entry) => (
          <PdfExportCheckbox
            key={entry.flag}
            labelKey={entry.labelKey}
            checked={options[entry.flag]}
            disabled={isBusy}
            onChange={() => toggleFlag(entry.flag)}
          />
        ))}
      </PdfExportSection>

      <PdfExportSection titleKey="gardenPdf.grids_section" divided>
        {BED_GRID_LAYERS.map((layer) => (
          <PdfExportCheckbox
            key={layer.key}
            labelKey={layer.labelKey}
            checked={options.gridLayers.some(({ key }) => key === layer.key)}
            disabled={isBusy}
            onChange={() => toggleGrid(layer.key)}
          />
        ))}
      </PdfExportSection>

      <PdfExportSection titleKey="bed.export.section_beds" divided>
        <BedSelectorList
          beds={placedBeds}
          selectedBedIds={options.selectedBedIds}
          onToggleBed={toggleBed}
          onSelectAll={selectAllBeds}
          onDeselectAll={deselectAllBeds}
          disabled={isBusy}
        />
      </PdfExportSection>
    </PdfExportModalShell>
  );
}
