import { useState, type JSX } from 'react';

import { t } from '../../i18n/core/t';
import '../../i18n/messages/locationSharing';
import Button from '../../shared/components/Button/Button';
import { ErrorResponse } from '../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../shared/components/Loader/Loader';
import { ConfirmModal } from '../../shared/components/Modal/ConfirmModal';
import { useToastActions } from '../../shared/toast/useToast';
import type { LocationInvitation } from '../../types/Location/LocationSharing';
import InvitationCard from './components/InvitationCard/InvitationCard';
import { useLocationInvitations } from './hooks/useLocationInvitations';
import {
  INVITATION_FAILURE_KEYS,
  sharingFailureMessage
} from './utils/sharingFailureMessage';

import './locationSharing.css';

interface AcceptedLocation {
  readonly id: string;
  readonly name: string;
}

function NoInvitations(): JSX.Element {
  return (
    <div className="location-sharing__empty">
      <h2 className="location-sharing__subtitle">
        {t('locationSharing.invitations.empty_title')}
      </h2>
      <p className="location-sharing__text">
        {t('locationSharing.invitations.empty_description')}
      </p>
      <Button to="/locations" variant="secondary">
        {t('locationSharing.invitations.back')}
      </Button>
    </div>
  );
}

function AcceptedNotice({
  location
}: {
  readonly location: AcceptedLocation | null;
}): JSX.Element {
  const name = location?.name ?? '';
  return (
    <div className={location ? 'location-sharing__notice' : undefined}>
      <output>
        {location && t('locationSharing.invitations.accepted', { name })}
      </output>
      {location && (
        <Button
          to={`/locations/${location.id}/layout`}
          variant="primary"
          size="sm"
        >
          {t('locationSharing.invitations.open_location', { name })}
        </Button>
      )}
    </div>
  );
}

export default function InvitationsPage(): JSX.Element {
  const { query, accept, decline } = useLocationInvitations();
  const { showErrorToast, showSuccessToast } = useToastActions();
  const [accepted, setAccepted] = useState<AcceptedLocation | null>(null);
  const [declining, setDeclining] = useState<LocationInvitation | null>(null);
  const isAnswering = accept.isPending || decline.isPending;

  const showFailure = (error: unknown) =>
    showErrorToast(null, sharingFailureMessage(error, INVITATION_FAILURE_KEYS));

  const handleAccept = ({ id, locationName }: LocationInvitation) =>
    accept.mutate(id, {
      onSuccess: ({ locationId }) =>
        setAccepted({ id: locationId, name: locationName }),
      onError: showFailure
    });

  const handleDecline = ({ id }: LocationInvitation) =>
    decline.mutate(id, {
      onSuccess: () =>
        showSuccessToast(t('locationSharing.invitations.declined')),
      onError: showFailure,
      onSettled: () => setDeclining(null)
    });

  return (
    <main className="location-sharing">
      <header className="location-sharing__header">
        <h1 className="location-sharing__title">
          {t('locationSharing.invitations.title')}
        </h1>
        <p className="location-sharing__text">
          {t('locationSharing.invitations.intro')}
        </p>
      </header>

      <AcceptedNotice location={accepted} />

      {query.isPending && (
        <Loader labelKey="locationSharing.invitations.loading" />
      )}
      {query.isError && (
        <ErrorResponse
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && query.data.length === 0 && <NoInvitations />}
      {query.isSuccess && query.data.length > 0 && (
        <ul
          className="location-sharing__invitations"
          aria-label={t('locationSharing.invitations.list_label')}
        >
          {query.data.map((invitation) => (
            <InvitationCard
              key={invitation.id}
              invitation={invitation}
              isAnswering={isAnswering}
              onAccept={handleAccept}
              onDecline={setDeclining}
            />
          ))}
        </ul>
      )}

      {declining && (
        <ConfirmModal
          isOpen
          variant="warning"
          title={t('locationSharing.invitations.decline_title')}
          prompt={t('locationSharing.invitations.decline_prompt', {
            name: declining.locationName
          })}
          confirmText={t('locationSharing.invitations.decline')}
          loadingText={t('locationSharing.invitations.declining')}
          isLoading={decline.isPending}
          onConfirm={() => handleDecline(declining)}
          onCancel={() => setDeclining(null)}
        />
      )}
    </main>
  );
}
