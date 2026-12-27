import type { JSX } from 'react';
import { useParams } from 'react-router-dom';

import { t } from '../../i18n/core/t';
import '../../i18n/messages/locationSharing';
import Button from '../../shared/components/Button/Button';
import { ErrorResponse } from '../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../shared/components/Loader/Loader';
import { NotFound } from '../../shared/components/NotFound/NotFound';
import { classifyFailure } from '../../shared/errors/classifyFailure';
import { DETAIL_QUERY_META } from '../../shared/reactQuery/queryMeta';
import { isSharedWithMe } from '../../shared/utils/locationAccess';
import { useLocationForEdit } from '../settings/locations/hooks/useLocationForEdit';
import InvitedEmailsSection from './components/InvitedEmailsSection/InvitedEmailsSection';
import InviteForm from './components/InviteForm/InviteForm';
import LocationEditorsSection from './components/LocationEditorsSection/LocationEditorsSection';

import './locationSharing.css';

export default function LocationSharingPage(): JSX.Element {
  const { id = '' } = useParams<{ readonly id: string }>();
  const { location, isError, error, refetch } = useLocationForEdit(id);

  if (isError) {
    const isGone = classifyFailure(error, DETAIL_QUERY_META) === 'notFound';
    return (
      <main className="location-sharing">
        {isGone ? (
          <NotFound
            titleKey="locationSharing.page.gone_title"
            messageKey="locationSharing.page.gone_message"
            backTo="/locations"
            backLabelKey="locationSharing.page.back"
          />
        ) : (
          <ErrorResponse error={error} onRetry={() => void refetch()} />
        )}
      </main>
    );
  }

  if (!location) {
    return (
      <main className="location-sharing">
        <Loader labelKey="locationSharing.page.loading" />
      </main>
    );
  }

  if (isSharedWithMe(location)) {
    return (
      <main className="location-sharing">
        <h1 className="location-sharing__title">
          {t('locationSharing.page.owner_only_title')}
        </h1>
        <p className="location-sharing__text">
          {t('locationSharing.page.owner_only_message')}
        </p>
        <div>
          <Button to="/locations" variant="secondary">
            {t('locationSharing.page.back')}
          </Button>
        </div>
      </main>
    );
  }

  return (
    <main className="location-sharing">
      <header className="location-sharing__header">
        <h1 className="location-sharing__title">
          {t('locationSharing.page.title', { name: location.name })}
        </h1>
        <p className="location-sharing__text">
          {t('locationSharing.page.intro')}
        </p>
      </header>
      <InviteForm locationId={id} />
      <InvitedEmailsSection locationId={id} />
      <LocationEditorsSection locationId={id} />
      <div>
        <Button to="/locations" variant="secondary">
          {t('locationSharing.page.back')}
        </Button>
      </div>
    </main>
  );
}
