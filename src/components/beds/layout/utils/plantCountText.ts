import { t } from '../../../../i18n/core/t';
import type { I18nKey } from '../../../../i18n/core/types';
import '../../../../i18n/messages/plantLegend';
import type { PlantLegendRow } from './bedPlantLegend';

type CountedState = 'planned' | 'harvested' | 'dead';

const STATE_TEXTS: Readonly<
  Record<CountedState, { readonly one: I18nKey; readonly many: I18nKey }>
> = {
  planned: { one: 'plantLegend.planned_one', many: 'plantLegend.planned' },
  harvested: {
    one: 'plantLegend.harvested_one',
    many: 'plantLegend.harvested'
  },
  dead: { one: 'plantLegend.dead_one', many: 'plantLegend.dead' }
};

const COUNTED_STATES: readonly CountedState[] = [
  'planned',
  'harvested',
  'dead'
];

export function plantCountText(row: PlantLegendRow): string {
  const states = COUNTED_STATES.filter((state) => row[state] > 0).map(
    (state) =>
      row[state] === 1
        ? t(STATE_TEXTS[state].one)
        : t(STATE_TEXTS[state].many, { count: row[state] })
  );
  return [String(row.total), ...states].join(' · ');
}
