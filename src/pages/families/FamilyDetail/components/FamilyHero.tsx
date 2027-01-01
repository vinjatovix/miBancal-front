import { useContext } from 'react';

import { t } from '../../../../i18n/core/t';
import { AuthContext } from '../../../../shared/auth/authContextDef';
import { EditButton } from '../../../../shared/components/ActionButtons';
import Badge from '../../../../shared/components/Badge/Badge';
import Icon from '../../../../shared/components/Icon/Icon';
import ScientificName from '../../../../shared/components/ScientificName/ScientificName';
import { ShareButton } from '../../../../shared/components/ShareButton/ShareButton';
import { familyPath } from '../../../../shared/seo/recordPaths';
import { capitalizeFirstLetter } from '../../../../shared/utils/capitalizeFirstLetter';
import type { Family } from '../../../../types/Family';

import './familyHero.css';

interface Props {
  readonly family: Family;
  readonly onEdit?: () => void;
  readonly isEditing?: boolean;
}

export function FamilyHero({ family, onEdit, isEditing }: Props) {
  const auth = useContext(AuthContext);
  const isEditor = auth?.isEditor ?? false;

  return (
    <header className="family-hero">
      <div className="family-hero__title-row">
        <h1>{capitalizeFirstLetter(family.name)}</h1>
        {!isEditing && (
          <div className="family-hero__actions">
            <ShareButton
              name={capitalizeFirstLetter(family.name)}
              path={familyPath(family.slug)}
            />
            {isEditor && onEdit && (
              <EditButton
                onClick={onEdit}
                ariaLabel={t('family.detail.edit_family')}
                label={t('family.detail.edit_family')}
              />
            )}
          </div>
        )}
      </div>

      <div className="family-hero-grid">
        {family.extra?.order && (
          <p className="family-hero__scientific">
            <Icon name="explore" decorative />{' '}
            <strong>{t('family.hero.order')}:</strong> {family.extra.order}
          </p>
        )}

        <p className="family-hero__scientific">
          <Icon name="microscope" decorative />{' '}
          <strong>{t('family.hero.scientific_name')}:</strong>{' '}
          <ScientificName>{family.scientificName}</ScientificName>
        </p>

        {family.extra?.speciesCount && (
          <p className="family-hero__scientific">
            <Icon name="bar_chart" decorative />{' '}
            <strong>{t('family.hero.species')}:</strong>{' '}
            {family.extra.speciesCount}
          </p>
        )}
      </div>

      <div className="family-hero__aliases">
        <span className="family-hero__label">{t('family.hero.aliases')}:</span>
        {family.aliases.map((alias) => (
          <Badge key={alias} variant="alias" icon="label">
            {capitalizeFirstLetter(alias)}
          </Badge>
        ))}
      </div>

      {family.extra?.distribution && (
        <p>
          <Icon name="public" decorative />{' '}
          <strong>{t('family.hero.distribution')}:</strong>{' '}
          {family.extra.distribution}
        </p>
      )}
    </header>
  );
}
