import type { CropDetailsForm } from './useCropDetailsForm';
import type { CropDetailsPanel } from './useCropDetailsPanel';
import type { GuardedPlanActions } from './useGuardedPlanActions';

export interface CropDetailsView {
  readonly form: CropDetailsForm;
  readonly panel: CropDetailsPanel;
  readonly question: Omit<GuardedPlanActions, 'request'>;
}
