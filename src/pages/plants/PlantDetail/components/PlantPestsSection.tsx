import { useId } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import BodySection from '../../../../shared/components/BodySection/BodySection';
import { Loader } from '../../../../shared/components/Loader/Loader';
import { anomalyPath } from '../../../../shared/seo/recordPaths';
import { usePlantAnomalySummaries } from '../../hooks/usePlantAnomalySummaries';
import {
  groupPlantAnomalies,
  type PlantAnomalyGroup
} from '../../utils/groupPlantAnomalies';

import './plantPestsSection.css';

interface PlantPestsSectionProps {
  readonly anomalies?: readonly string[];
}

function PlantPestsGroups({
  groups
}: {
  readonly groups: readonly PlantAnomalyGroup[];
}) {
  const baseId = useId();
  return (
    <div className="plant-pests">
      {groups.map(({ category, items }) => (
        <section
          key={category}
          aria-labelledby={`${baseId}-${category}`}
          className="plant-pests__group"
        >
          <h3 id={`${baseId}-${category}`} className="plant-pests__group-title">
            {tValue('anomaly.categoryValues', category)}
          </h3>
          <ul className="plant-pests__list">
            {items.map((anomaly) => (
              <li key={anomaly.slug} className="plant-pests__item">
                <Link
                  to={anomalyPath(anomaly.slug)}
                  className="plant-pests__link"
                >
                  {anomaly.name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export function PlantPestsSection({ anomalies }: PlantPestsSectionProps) {
  const { data, isPending, isError, refetch } =
    usePlantAnomalySummaries(anomalies);

  if (!anomalies?.length) {
    return null;
  }

  if (isPending || isError) {
    return (
      <BodySection title={t('plant.pests.title')} icon="crisis_alert">
        {isPending ? (
          <Loader labelKey="plant.pests.loading" />
        ) : (
          <div className="plant-pests__error">
            <p>{t('plant.pests.error')}</p>
            <button
              type="button"
              className="plant-pests__retry"
              onClick={() => void refetch()}
            >
              {t('errors.actions.retry')}
            </button>
          </div>
        )}
      </BodySection>
    );
  }

  const groups = groupPlantAnomalies(anomalies, data);
  if (groups.length === 0) {
    return null;
  }

  return (
    <BodySection title={t('plant.pests.title')} icon="crisis_alert">
      <PlantPestsGroups groups={groups} />
    </BodySection>
  );
}
