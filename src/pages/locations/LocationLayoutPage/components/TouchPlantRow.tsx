import type { JSX } from 'react';

import type { BedPlantLegendProps } from '../../../../components/beds/layout/BedPlantLegend';
import { plantCountText } from '../../../../components/beds/layout/utils/plantCountText';
import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/plantLegend';

import './touchPlantRow.css';

export type TouchPlantRowProps = Pick<
  BedPlantLegendProps,
  'bedName' | 'rows' | 'highlightedPlantId' | 'onTogglePlant'
>;

export default function TouchPlantRow({
  bedName,
  rows,
  highlightedPlantId,
  onTogglePlant
}: TouchPlantRowProps): JSX.Element {
  return (
    <ul
      className="touch-plant-row"
      aria-label={t('plantLegend.title', { bed: bedName })}
    >
      {rows.map((row) => (
        <li key={row.plantId} className="touch-plant-row__item">
          <button
            type="button"
            className="touch-plant-row__plant"
            aria-pressed={row.plantId === highlightedPlantId}
            aria-label={t('plantLegend.row_label', {
              name: row.name,
              count: plantCountText(row)
            })}
            onClick={() => onTogglePlant(row.plantId)}
          >
            <span className="touch-plant-row__chip">
              <span className="touch-plant-row__number">{row.number}</span>
              {row.name}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
