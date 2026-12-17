import type { JSX } from 'react';

import {
  GROWING_SPACE_KINDS,
  type GrowingSpaceKind
} from '../../../../components/beds/BedForm/growingSpaceProfiles';
import Drawer from '../../../../shared/components/Drawer/Drawer';
import GrowingSpaceCreateForm from './GrowingSpaceCreateForm';
import type { AddOption } from './layoutAddOptions';

export interface LayoutAddPanelProps {
  readonly panel: AddOption | null;
  readonly locationId: string;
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
  onClose,
  onBedCreated
}: LayoutAddPanelProps): JSX.Element {
  const kind = asGrowingSpaceKind(panel);

  const handleCreated = (bedId: string) => {
    onBedCreated(bedId);
    onClose();
  };

  return (
    <Drawer
      isOpen={kind !== null}
      onClose={onClose}
      position="right"
      width={PANEL_WIDTH}
    >
      {kind && (
        <GrowingSpaceCreateForm
          key={kind}
          kind={kind}
          locationId={locationId}
          onCreated={handleCreated}
          onClose={onClose}
        />
      )}
    </Drawer>
  );
}
