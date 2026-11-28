import { t } from '../../../../i18n/core/t';
import Icon from '../../../../shared/components/Icon/Icon';
import type { IconName } from '../../../../shared/components/Icon/iconPaths';
import { getDomainFromUrl } from '../../../../shared/utils/getDomainFromUrl';
import type { SupportResource } from '../../../../types/SupportResource';

import './anomalyRemedySources.css';

export interface AnomalyRemedySourcesProps {
  readonly resources: readonly SupportResource[];
}

const RESOURCE_ICONS: Record<SupportResource['type'], IconName> = {
  video: 'movie',
  image: 'image',
  article: 'description'
};

export function AnomalyRemedySources({ resources }: AnomalyRemedySourcesProps) {
  if (resources.length === 0) {
    return null;
  }

  return (
    <details className="anomaly-remedy__sources">
      <summary className="anomaly-remedy__sources-summary">
        {t('anomaly.remedies.sources_count', { count: resources.length })}
      </summary>
      <ul className="anomaly-remedy__sources-list">
        {resources.map((resource, index) => {
          const icon = RESOURCE_ICONS[resource.type];
          const title = resource.title || getDomainFromUrl(resource.url);

          return (
            <li
              key={`${resource.url}-${index}`}
              className="anomaly-remedy__source-item"
              data-resource-type={resource.type}
            >
              <a
                href={resource.url}
                target="_blank"
                rel="noopener noreferrer"
                className="anomaly-remedy__source-link"
              >
                <Icon
                  name={icon}
                  decorative
                  className="anomaly-remedy__source-icon"
                />
                <span className="anomaly-remedy__source-title">{title}</span>
              </a>
              {resource.source && (
                <span className="anomaly-remedy__source-origin">
                  {resource.source}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </details>
  );
}
