import { t } from '../../../../i18n/core/t';
import { tValue } from '../../../../i18n/core/tValue';
import Badge from '../../../../shared/components/Badge/Badge';
import BodySection from '../../../../shared/components/BodySection/BodySection';
import { SourcesDisclosure } from '../../../../shared/components/SourcesDisclosure/SourcesDisclosure';
import { formatDecimal } from '../../../../shared/utils/formatDecimal';
import type {
  PlantThermal,
  PlantThermalMilestone
} from '../../../../types/Plants/PlantThermal';

import './plantThermalSection.css';

interface PlantThermalSectionProps {
  readonly thermal?: PlantThermal;
}

function celsius(value: number): string {
  return t('plant.thermal.celsius', { value: formatDecimal(value) });
}

function ThermalMilestoneItem({
  milestone
}: {
  readonly milestone: PlantThermalMilestone;
}) {
  return (
    <li className="plant-thermal__milestone">
      <span className="plant-thermal__milestone-line">
        {t('plant.thermal.milestone_line', {
          milestone: tValue(
            'plant.thermal.milestoneValues',
            milestone.milestone
          ),
          gdd: t('plant.thermal.gdd', {
            value: formatDecimal(milestone.targetGdd)
          }),
          fromEvent: tValue(
            'plant.thermal.fromEventValues',
            milestone.fromEvent
          )
        })}
      </span>
      {milestone.approximate && <Badge>{t('plant.thermal.approximate')}</Badge>}
      {milestone.description && (
        <p className="plant-thermal__milestone-description">
          {milestone.description}
        </p>
      )}
    </li>
  );
}

export function PlantThermalSection({ thermal }: PlantThermalSectionProps) {
  if (!thermal) {
    return null;
  }

  const sources = thermal.sources ?? [];

  return (
    <BodySection title={t('plant.thermal.title')} icon="thermostat">
      <p className="plant-thermal__explanation">
        {t('plant.thermal.explanation')}
      </p>
      <dl className="plant-thermal__temperatures">
        <div className="plant-thermal__temperature">
          <dt>{t('plant.thermal.base_label')}</dt>
          <dd>{celsius(thermal.baseTemperature)}</dd>
        </div>
        {thermal.upperCutoff !== undefined && (
          <div className="plant-thermal__temperature">
            <dt>{t('plant.thermal.cutoff_label')}</dt>
            <dd>{celsius(thermal.upperCutoff)}</dd>
          </div>
        )}
      </dl>
      <ul className="plant-thermal__milestones">
        {thermal.milestones.map((milestone) => (
          <ThermalMilestoneItem
            key={milestone.milestone}
            milestone={milestone}
          />
        ))}
      </ul>
      {sources.length > 0 && (
        <SourcesDisclosure
          summary={t('plant.thermal.sources_count', { count: sources.length })}
        >
          {sources.map((source, index) => (
            <li key={`${source}-${index}`} className="plant-thermal__source">
              {source}
            </li>
          ))}
        </SourcesDisclosure>
      )}
    </BodySection>
  );
}
