import { useCallback, useState } from 'react';

import { useLocalToday } from '../../../../shared/hooks/useLocalToday';
import { isCalendarDate } from '../../../../shared/utils/calendarDay';

export interface SowingDay {
  readonly sowingDay: string;
  readonly today: string;
  readonly isMissing: boolean;
  readonly chooseSowingDay: (day: string) => void;
  readonly reset: () => void;
}

export function useSowingDay(): SowingDay {
  const [chosenDay, setChosenDay] = useState<string | null>(null);
  const today = useLocalToday();
  const sowingDay = chosenDay ?? today;

  const reset = useCallback(() => setChosenDay(null), []);

  return {
    sowingDay,
    today,
    isMissing: !isCalendarDate(sowingDay),
    chooseSowingDay: setChosenDay,
    reset
  };
}
