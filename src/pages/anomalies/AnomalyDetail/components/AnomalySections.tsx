import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import BodySection from '../../../../shared/components/BodySection/BodySection';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import {
  type Anomaly,
  type AnomalyTextListField
} from '../../../../types/Anomaly/Anomaly';
import { AnomalyRemedies } from './AnomalyRemedies';

import './anomalySections.css';

interface Props {
  readonly anomaly: Anomaly;
}

const PRE_REMEDY_FIELDS: readonly AnomalyTextListField[] = [
  'symptoms',
  'damage',
  'causes',
  'affectedCrops'
];

const POST_REMEDY_FIELDS: readonly AnomalyTextListField[] = [
  'prevention',
  'treatment',
  'naturalEnemies'
];

const LIST_SECTION_ICONS: Record<AnomalyTextListField, IconName> = {
  symptoms: 'warning',
  damage: 'dangerous',
  causes: 'science',
  affectedCrops: 'potted_plant',
  prevention: 'shield',
  treatment: 'check_circle',
  naturalEnemies: 'spa'
};

function listTitle(field: AnomalyTextListField): string {
  return t(`anomaly.sections.${field}` satisfies I18nKey);
}

export function AnomalySections({ anomaly }: Props) {
  const preLists = PRE_REMEDY_FIELDS.filter(
    (field) => (anomaly[field]?.length ?? 0) > 0
  );
  const postLists = POST_REMEDY_FIELDS.filter(
    (field) => (anomaly[field]?.length ?? 0) > 0
  );
  const hasRemedies = (anomaly.remedies?.length ?? 0) > 0;

  if (
    !anomaly.description &&
    preLists.length === 0 &&
    postLists.length === 0 &&
    !hasRemedies
  ) {
    return (
      <p className="anomaly-sections__empty">{t('anomaly.detail.no_data')}</p>
    );
  }

  return (
    <>
      {anomaly.description && (
        <BodySection
          title={t('anomaly.sections.description')}
          icon="description"
        >
          <p>{anomaly.description}</p>
        </BodySection>
      )}

      {preLists.map((field) => (
        <BodySection
          key={field}
          title={listTitle(field)}
          icon={LIST_SECTION_ICONS[field]}
        >
          <ul className="anomaly-sections__list">
            {anomaly[field]?.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </BodySection>
      ))}

      <AnomalyRemedies remedies={anomaly.remedies} />

      {postLists.map((field) => (
        <BodySection
          key={field}
          title={listTitle(field)}
          icon={LIST_SECTION_ICONS[field]}
        >
          <ul className="anomaly-sections__list">
            {anomaly[field]?.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </BodySection>
      ))}
    </>
  );
}
