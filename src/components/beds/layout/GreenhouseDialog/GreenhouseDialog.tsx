import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import Modal from '../../../../shared/components/Modal/Modal';
import GreenhouseDialogForm, {
  type GreenhouseDialogMode,
  type GreenhouseFormField
} from './GreenhouseDialogForm';
import type { GreenhouseFormValues } from './greenhouseForm';

import '../../BedCreateDrawer/bedCreateDrawer.css';
import './greenhouseDialog.css';

export interface GreenhouseDialogProps {
  readonly isOpen: boolean;
  readonly mode: GreenhouseDialogMode;
  readonly initial?: GreenhouseFormValues;
  readonly error: string | null;
  readonly invalidFields?: readonly GreenhouseFormField[];
  readonly submitting: boolean;
  readonly onSubmit: (values: GreenhouseFormValues, requestId: string) => void;
  readonly onClose: () => void;
}

export default function GreenhouseDialog({
  isOpen,
  mode,
  initial,
  error,
  invalidFields,
  submitting,
  onSubmit,
  onClose
}: GreenhouseDialogProps): JSX.Element {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={t(
        mode === 'create'
          ? 'bed.layout.greenhouse.form.create_title'
          : 'bed.layout.greenhouse.form.edit_title'
      )}
      preventClose={submitting}
      maxWidth="28rem"
      className="greenhouse-dialog"
    >
      {isOpen && (
        <GreenhouseDialogForm
          mode={mode}
          initial={initial}
          error={error}
          invalidFields={invalidFields}
          submitting={submitting}
          onSubmit={onSubmit}
          onCancel={onClose}
        />
      )}
    </Modal>
  );
}
