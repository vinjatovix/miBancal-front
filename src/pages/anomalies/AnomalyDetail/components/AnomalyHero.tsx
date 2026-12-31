import { useContext } from 'react';

import AnomalyStatusBadge from '../../../../components/anomalies/AnomalyStatusBadge/AnomalyStatusBadge';
import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import { AuthContext } from '../../../../shared/auth/authContextDef';
import {
  DeleteButton,
  EditButton
} from '../../../../shared/components/ActionButtons';
import Badge from '../../../../shared/components/Badge/Badge';
import Icon from '../../../../shared/components/Icon/Icon';
import ScientificName from '../../../../shared/components/ScientificName/ScientificName';
import { ShareButton } from '../../../../shared/components/ShareButton/ShareButton';
import { anomalyPath } from '../../../../shared/seo/recordPaths';
import { capitalizeFirstLetter } from '../../../../shared/utils/capitalizeFirstLetter';
import type { Anomaly } from '../../../../types/Anomaly/Anomaly';
import { AnomalyImageCarousel } from './AnomalyImageCarousel';

import './anomalyHero.css';

interface Props {
  readonly anomaly: Anomaly;
  readonly onEdit?: () => void;
  readonly onDelete?: () => void;
  readonly isEditing?: boolean;
}

function formatDeletedAt(deletedAt: string): string {
  return new Date(deletedAt).toLocaleDateString('es-ES');
}

export function AnomalyHero({ anomaly, onEdit, onDelete, isEditing }: Props) {
  const auth = useContext(AuthContext);
  const isEditor = auth?.isEditor ?? false;
  const canDelete = isEditor && onDelete && anomaly.status === 'ACTIVE';
  const images = (anomaly.resources ?? []).filter((r) => r.type === 'image');

  return (
    <header className="anomaly-hero">
      <div className="anomaly-hero__title-row">
        <h1>{capitalizeFirstLetter(anomaly.name)}</h1>
        <div className="anomaly-hero__actions">
          {anomaly.status !== 'DELETED' && !isEditing && (
            <ShareButton
              name={capitalizeFirstLetter(anomaly.name)}
              path={anomalyPath(anomaly.slug)}
            />
          )}
          {isEditor && onEdit && !isEditing && (
            <EditButton
              onClick={onEdit}
              ariaLabel={t('anomaly.detail.edit')}
              label={t('anomaly.detail.edit')}
            />
          )}
          {canDelete && !isEditing && (
            <DeleteButton
              onClick={onDelete}
              ariaLabel={t('anomaly.detail.delete')}
              label={t('anomaly.detail.delete')}
            />
          )}
        </div>
      </div>

      <div className="anomaly-hero__badges">
        <Badge variant="family">
          {tValue('anomaly.categoryValues', anomaly.category)}
        </Badge>
        <AnomalyStatusBadge status={anomaly.status} />
      </div>

      {anomaly.scientificName && (
        <p>
          <Icon name="microscope" decorative />{' '}
          <strong>{t('anomaly.detail.scientific_name')}:</strong>{' '}
          <ScientificName>{anomaly.scientificName}</ScientificName>
        </p>
      )}

      <p>
        <Icon name="tag" decorative />{' '}
        <strong>{t('anomaly.detail.slug')}:</strong> {anomaly.slug}
      </p>

      {anomaly.deletedAt && (
        <p>
          {t('anomaly.detail.deleted_at', {
            date: formatDeletedAt(anomaly.deletedAt)
          })}
        </p>
      )}

      {!isEditing && images.length === 1 && (
        <figure className="anomaly-hero__figure">
          <img
            src={images[0].url}
            alt={images[0].title || anomaly.name}
            className="anomaly-hero__img"
            loading="lazy"
          />
          {(images[0].title || images[0].source) && (
            <figcaption className="anomaly-hero__caption">
              {images[0].title && (
                <span className="anomaly-hero__caption-title">
                  {images[0].title}
                </span>
              )}
              {images[0].source && (
                <span className="anomaly-hero__caption-source">
                  {t('anomaly.hero.source', { source: images[0].source })}
                </span>
              )}
            </figcaption>
          )}
        </figure>
      )}

      {!isEditing && images.length >= 2 && (
        <AnomalyImageCarousel images={images} anomalyName={anomaly.name} />
      )}
    </header>
  );
}
