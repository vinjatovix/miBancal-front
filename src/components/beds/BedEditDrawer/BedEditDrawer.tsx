import type { ReactElement } from 'react';

import { useBedForEdit } from '../../../pages/beds/hooks/useBedForEdit';
import Drawer from '../../../shared/components/Drawer/Drawer';
import { Loader } from '../../../shared/components/Loader/Loader';
import BedEditForm from './BedEditForm';

import '../BedCreateDrawer/bedCreateDrawer.css';

export interface BedEditDrawerProps {
  readonly isOpen: boolean;
  readonly bedId: string | null;
  readonly onClose: () => void;
  readonly onSaved?: () => void;
}

export default function BedEditDrawer({
  isOpen,
  bedId,
  onClose,
  onSaved
}: BedEditDrawerProps): ReactElement | null {
  const { bed, etag, isLoading, refetch } = useBedForEdit(
    isOpen ? bedId : null
  );

  return (
    <Drawer isOpen={isOpen} onClose={onClose} position="right" width={480}>
      {isOpen && (isLoading || !bed) && (
        <div className="bed-create-drawer__dialog">
          <Loader labelKey="bed.edit.loading" />
        </div>
      )}
      {isOpen && !isLoading && bed && (
        <BedEditForm
          key={`${bed.id}:${bed.version}`}
          bed={bed}
          etag={etag ?? ''}
          onClose={onClose}
          onSaved={onSaved}
          onConflict={() => {
            void refetch();
          }}
        />
      )}
    </Drawer>
  );
}
