import type { JSX } from 'react';

import {
  GROWING_SPACE_KINDS,
  type GrowingSpaceKind
} from '../../../../components/beds/BedForm/growingSpaceProfiles';
import type { GreenhouseFormValues } from '../../../../components/beds/layout/GreenhouseForm/greenhouseFormValidation';
import GreenhouseFormPanel from '../../../../components/beds/layout/GreenhouseForm/GreenhouseFormPanel';
import Drawer from '../../../../shared/components/Drawer/Drawer';
import type { GreenhouseCreation } from '../hooks/useGreenhouseCreation';
import GrowingSpaceCreateForm from './GrowingSpaceCreateForm';
import type { AddOption } from './layoutAddOptions';

export interface LayoutAddPanelProps {
  readonly panel: AddOption | null;
  readonly locationId: string;
  readonly greenhouseCreation: GreenhouseCreation;
  readonly onClose: () => void;
  readonly onBedCreated: (bedId: string) => void;
}

const PANEL_WIDTH = 480;

function asGrowingSpaceKind(panel: AddOption | null): GrowingSpaceKind | null {
  return GROWING_SPACE_KINDS.find((kind) => kind === panel) ?? null;
}

export default function LayoutAddPanel({
  panel,
  locationId,
  greenhouseCreation,
  onClose,
  onBedCreated
}: LayoutAddPanelProps): JSX.Element {
  const kind = asGrowingSpaceKind(panel);
  const isGreenhouse = panel === 'greenhouse';
  const { reset, submit } = greenhouseCreation;
  const isGreenhouseSubmitting = isGreenhouse && greenhouseCreation.submitting;

  const handleClose = () => {
    if (isGreenhouseSubmitting) return;
    reset();
    onClose();
  };

  const handleCreated = (bedId: string) => {
    onBedCreated(bedId);
    onClose();
  };

  const handleGreenhouseSubmit = async (
    values: GreenhouseFormValues,
    requestId: string
  ) => {
    if ((await submit(values, requestId)) === 'closed') onClose();
  };

  return (
    <Drawer
      isOpen={kind !== null || isGreenhouse}
      onClose={handleClose}
      position="right"
      width={PANEL_WIDTH}
    >
      {kind && (
        <GrowingSpaceCreateForm
          key={kind}
          kind={kind}
          locationId={locationId}
          onCreated={handleCreated}
          onClose={handleClose}
        />
      )}
      {isGreenhouse && (
        <GreenhouseFormPanel
          key="greenhouse"
          mode="create"
          error={greenhouseCreation.error}
          invalidFields={greenhouseCreation.invalidFields}
          submitting={greenhouseCreation.submitting}
          onSubmit={(values, requestId) =>
            void handleGreenhouseSubmit(values, requestId)
          }
          onClose={handleClose}
        />
      )}
    </Drawer>
  );
}
