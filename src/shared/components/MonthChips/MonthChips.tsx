import { monthNames } from '../../../i18n/core/monthNames';
import { mapMonth } from '../../utils/mapMonth';
import './monthChips.css';

export interface MonthChipsProps {
  readonly months: number[];
  readonly hemisphere: 'north' | 'south';
}

export function MonthChips({ months, hemisphere }: MonthChipsProps) {
  return (
    <div className="month-chips">
      {monthNames().map(({ displayMonth, short, long }) => {
        const backendMonth = mapMonth(displayMonth, hemisphere);
        const active = months.includes(backendMonth);

        return (
          <span
            key={displayMonth}
            className={active ? 'month-chip month-chip--active' : 'month-chip'}
          >
            <span aria-hidden="true">{short}</span>
            <span className="sr-only">{long}</span>
          </span>
        );
      })}
    </div>
  );
}

export default MonthChips;
