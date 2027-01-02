import { useId, type JSX } from 'react';

import { t } from '../../../i18n/core/t';
import '../../../i18n/messages/plantLegend';
import Icon from '../../../shared/components/Icon/Icon';
import type { PlantLegendRow } from './utils/bedPlantLegend';
import { plantCountText } from './utils/plantCountText';

import './bedPlantLegend.css';

export interface BedPlantLegendProps {
  readonly bedName: string;
  readonly rows: readonly PlantLegendRow[];
  readonly highlightedPlantId: string | null;
  readonly onTogglePlant: (plantId: string) => void;
  readonly isExpanded: boolean;
  readonly onToggleExpanded: () => void;
}

export default function BedPlantLegend({
  bedName,
  rows,
  highlightedPlantId,
  onTogglePlant,
  isExpanded,
  onToggleExpanded
}: BedPlantLegendProps): JSX.Element {
  const listId = useId();
  const title = t('plantLegend.title', { bed: bedName });
  return (
    <section className="bed-plant-legend" aria-label={title}>
      <button
        type="button"
        className="bed-plant-legend__header"
        aria-expanded={isExpanded}
        aria-controls={listId}
        onClick={onToggleExpanded}
      >
        <span className="bed-plant-legend__title">{title}</span>
        <Icon name={isExpanded ? 'chevron_down' : 'chevron_up'} decorative />
      </button>
      <ul id={listId} className="bed-plant-legend__list" hidden={!isExpanded}>
        {rows.map((row) => {
          const count = plantCountText(row);
          return (
            <li key={row.plantId}>
              <button
                type="button"
                className="bed-plant-legend__row"
                aria-pressed={row.plantId === highlightedPlantId}
                aria-label={t('plantLegend.row_label', {
                  name: row.name,
                  count
                })}
                onClick={() => onTogglePlant(row.plantId)}
              >
                <span className="bed-plant-legend__number">{row.number}</span>
                <span className="bed-plant-legend__name">{row.name}</span>
                <span className="bed-plant-legend__count">{count}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
