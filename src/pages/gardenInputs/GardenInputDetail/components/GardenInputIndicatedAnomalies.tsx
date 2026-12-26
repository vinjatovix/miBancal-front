import { Link } from 'react-router-dom';

import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import Badge from '../../../../shared/components/Badge/Badge';
import { anomalyPath } from '../../../../shared/seo/recordPaths';
import { useAnomaliesForGardenInput } from '../../hooks/useAnomaliesForGardenInput';

import './gardenInputIndicatedAnomalies.css';

export interface GardenInputIndicatedAnomaliesProps {
  readonly inputSlug?: string;
}

export function GardenInputIndicatedAnomalies({
  inputSlug
}: GardenInputIndicatedAnomaliesProps) {
  const { data, isLoading, isError } = useAnomaliesForGardenInput(inputSlug);

  if (isLoading || isError || !data || data.data.length === 0) {
    return null;
  }

  return (
    <section className="garden-input-indicated-anomalies">
      <h2 className="garden-input-indicated-anomalies__heading">
        {t('gardenInput.detail.indicated_anomalies_title')}
      </h2>
      <div className="garden-input-indicated-anomalies__chips">
        {data.data.map((anomaly) => (
          <Link
            key={anomaly.id}
            to={anomalyPath(anomaly.slug)}
            className="garden-input-indicated-anomalies__chip"
          >
            <span className="garden-input-indicated-anomalies__chip-name">
              {anomaly.name}
            </span>
            <Badge variant="family">
              {tValue('anomaly.categoryValues', anomaly.category)}
            </Badge>
          </Link>
        ))}
      </div>
    </section>
  );
}
