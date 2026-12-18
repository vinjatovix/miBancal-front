import type { JSX } from 'react';

import GreenhouseDeleteDialog from '../../../../components/beds/layout/GreenhouseForm/GreenhouseDeleteDialog';
import GreenhouseFormPanel from '../../../../components/beds/layout/GreenhouseForm/GreenhouseFormPanel';
import Drawer from '../../../../shared/components/Drawer/Drawer';
import type { GreenhouseManagement } from '../hooks/useGreenhouseManagement';

export interface GreenhouseManagementDialogsProps {
  readonly management: GreenhouseManagement;
}

const PANEL_WIDTH = 480;

export default function GreenhouseManagementDialogs({
  management
}: GreenhouseManagementDialogsProps): JSX.Element {
  const { editing, deleting, submitting, close } = management;
  const closeUnlessBusy = () => {
    if (!submitting) close();
  };

  return (
    <>
      <Drawer
        isOpen={editing !== null}
        onClose={closeUnlessBusy}
        position="right"
        width={PANEL_WIDTH}
      >
        {editing && (
          <GreenhouseFormPanel
            key={`${editing.id}-${editing.version}`}
            mode="edit"
            initial={editing}
            error={management.error}
            invalidFields={management.invalidFields}
            submitting={submitting}
            validateRules={management.validateRules}
            onSubmit={management.submitEdit}
            onClose={closeUnlessBusy}
          />
        )}
      </Drawer>

      <GreenhouseDeleteDialog
        isOpen={deleting !== null}
        name={deleting?.name ?? ''}
        bedCount={management.deletingBedCount}
        isDeleting={submitting}
        onConfirm={management.confirmDelete}
        onCancel={closeUnlessBusy}
      />
    </>
  );
}
