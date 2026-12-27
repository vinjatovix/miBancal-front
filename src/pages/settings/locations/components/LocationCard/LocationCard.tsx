import { Link } from 'react-router-dom';

import { t } from '../../../../../i18n/core/t';
import {
  DeleteButton,
  EditButton
} from '../../../../../shared/components/ActionButtons';
import Icon from '../../../../../shared/components/Icon/Icon';
import type { Location } from '../../../../../types/Location/Location';
import { IS_LOCATION_SHARING_ENABLED } from '../../../../../config/features';
import '../../../../../i18n/messages/locationSharing';
import Button from '../../../../../shared/components/Button/Button';
import { isSharedWithMe } from '../../../../../shared/utils/locationAccess';

import './locationCard.css';

export interface LocationCardProps {
  readonly location: Location;
  readonly onEdit: (location: Location) => void;
  readonly onDelete: (location: Location) => void;
  readonly onLeave: (location: Location) => void;
}

function sharedByText({ ownerUsername }: Location): string {
  return ownerUsername
    ? t('location.card.shared_by', { name: ownerUsername })
    : t('location.card.shared');
}

export default function LocationCard({
  location,
  onEdit,
  onDelete,
  onLeave
}: LocationCardProps) {
  const { latitude, longitude, name } = location;
  const isShared = isSharedWithMe(location);
  const hasCoordinates =
    typeof latitude === 'number' && typeof longitude === 'number';

  return (
    <article className="location-card" aria-label={location.name}>
      <header className="location-card__header">
        <h2 className="location-card__name">{location.name}</h2>
        {isShared && (
          <p className="location-card__owner">{sharedByText(location)}</p>
        )}
      </header>

      <div className="location-card__details">
        <div className="location-card__detail-item">
          <span>{t('location.card.coordinates')}:</span>
          <strong>
            {hasCoordinates
              ? `${latitude.toFixed(4)}°, ${longitude.toFixed(4)}°`
              : t('location.card.coordinates_missing')}
          </strong>
        </div>
      </div>

      <footer className="location-card__actions">
        <Link
          to={`/locations/${location.id}/layout`}
          className="location-card__layout-link"
        >
          <Icon name="explore" decorative />
          <span>{t('location.card.view_layout')}</span>
        </Link>
        <div className="location-card__secondary-actions">
          {IS_LOCATION_SHARING_ENABLED && !isShared && (
            <Button
              to={`/locations/${location.id}/sharing`}
              variant="secondary"
              size="sm"
              aria-label={t('location.open_sharing', { name })}
            >
              {t('location.card.share')}
            </Button>
          )}
          <EditButton
            ariaLabel={t('location.open_edit', { name: location.name })}
            onClick={() => onEdit(location)}
          />
          {IS_LOCATION_SHARING_ENABLED && isShared && (
            <Button
              variant="secondary"
              size="sm"
              aria-label={t('locationSharing.leave.action_label', { name })}
              onClick={() => onLeave(location)}
            >
              {t('locationSharing.leave.action')}
            </Button>
          )}
          {!isShared && (
            <DeleteButton
              ariaLabel={t('location.open_delete', { name })}
              onClick={() => onDelete(location)}
            />
          )}
        </div>
      </footer>
    </article>
  );
}
