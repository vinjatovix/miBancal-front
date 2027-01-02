import type { CropDetailsForm } from './useCropDetailsForm';
import type { CropDetailsPanel } from './useCropDetailsPanel';

export interface CropDetailsView {
  readonly form: CropDetailsForm;
  readonly panel: CropDetailsPanel;
  readonly closePanelThen: (onClosed: () => void) => void;
}
