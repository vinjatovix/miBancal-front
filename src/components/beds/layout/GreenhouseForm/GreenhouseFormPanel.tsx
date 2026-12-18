import type { JSX } from 'react';

import BedFormPanel from '../../BedFormPanel/BedFormPanel';
import GreenhouseForm, {
  type GreenhouseFormField,
  type GreenhouseFormMode,
  type GreenhouseRulesValidator
} from './GreenhouseForm';
import type { GreenhouseFormValues } from './greenhouseFormValidation';

export interface GreenhouseFormPanelProps {
  readonly mode: GreenhouseFormMode;
  readonly initial?: GreenhouseFormValues;
  readonly error: string | null;
  readonly invalidFields?: readonly GreenhouseFormField[];
  readonly submitting: boolean;
  readonly validateRules?: GreenhouseRulesValidator;
  readonly onSubmit: (values: GreenhouseFormValues, requestId: string) => void;
  readonly onClose: () => void;
}

export default function GreenhouseFormPanel({
  mode,
  initial,
  error,
  invalidFields,
  submitting,
  validateRules,
  onSubmit,
  onClose
}: GreenhouseFormPanelProps): JSX.Element {
  return (
    <BedFormPanel
      titleKey={
        mode === 'create'
          ? 'bed.layout.greenhouse.form.create_title'
          : 'bed.layout.greenhouse.form.edit_title'
      }
      helpKey="bed.layout.greenhouse.form.help"
      closeLabelKey="bed.drawer.close"
      onClose={onClose}
    >
      <GreenhouseForm
        mode={mode}
        initial={initial}
        error={error}
        invalidFields={invalidFields}
        submitting={submitting}
        validateRules={validateRules}
        onSubmit={onSubmit}
        onCancel={onClose}
      />
    </BedFormPanel>
  );
}
