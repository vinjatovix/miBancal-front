import type { JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/locationSharing';
import Button from '../../../../shared/components/Button/Button';
import { formatInstantDay } from '../../../../shared/utils/formatInstantDay';
import type { LocationInvitation } from '../../../../types/Location/LocationSharing';

import './invitationCard.css';

interface InvitationCardProps {
  readonly invitation: LocationInvitation;
  readonly isAnswering: boolean;
  readonly onAccept: (invitation: LocationInvitation) => void;
  readonly onDecline: (invitation: LocationInvitation) => void;
}

export default function InvitationCard({
  invitation,
  isAnswering,
  onAccept,
  onDecline
}: InvitationCardProps): JSX.Element {
  const { locationName: name, invitedBy, expiresAt } = invitation;
  return (
    <li className="invitation-card">
      <h2 className="invitation-card__name">{name}</h2>
      <p className="invitation-card__text">
        {t('locationSharing.invitations.invited_by', { name: invitedBy })}
      </p>
      <p className="invitation-card__text">
        {t('locationSharing.invitations.expires', {
          day: formatInstantDay(expiresAt)
        })}
      </p>
      <div className="invitation-card__actions">
        <Button
          variant="primary"
          disabled={isAnswering}
          aria-label={t('locationSharing.invitations.accept_label', { name })}
          onClick={() => onAccept(invitation)}
        >
          {t('locationSharing.invitations.accept')}
        </Button>
        <Button
          variant="secondary"
          disabled={isAnswering}
          aria-label={t('locationSharing.invitations.decline_label', { name })}
          onClick={() => onDecline(invitation)}
        >
          {t('locationSharing.invitations.decline')}
        </Button>
      </div>
    </li>
  );
}
