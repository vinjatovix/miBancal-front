import { useState, type JSX } from 'react';
import { Link } from 'react-router-dom';

import BedEditDrawer from '../../../components/beds/BedEditDrawer/BedEditDrawer';
import { t } from '../../../i18n/core/t';
import Button from '../../../shared/components/Button/Button';
import type { Bed } from '../../../types/Bed/Bed';

export interface BedWithoutLocationNoticeProps {
  readonly bed: Bed;
}

export default function BedWithoutLocationNotice({
  bed
}: BedWithoutLocationNoticeProps): JSX.Element {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <main className="bed-detail-redirect">
      <section className="bed-detail-redirect__notice">
        <h1 className="bed-detail-redirect__title">
          {t('bed.detail.no_location_title', { name: bed.name })}
        </h1>
        <p className="bed-detail-redirect__description">
          {t('bed.detail.no_location_description')}
        </p>
        <div className="bed-detail-redirect__actions">
          <Button variant="primary" onClick={() => setIsDrawerOpen(true)}>
            {t('bed.detail.assign_location')}
          </Button>
          <Link to="/beds" className="bed-detail-redirect__back">
            {t('bed.detail.back_to_list')}
          </Link>
        </div>
      </section>
      <BedEditDrawer
        isOpen={isDrawerOpen}
        bedId={bed.id}
        onClose={() => setIsDrawerOpen(false)}
      />
    </main>
  );
}
