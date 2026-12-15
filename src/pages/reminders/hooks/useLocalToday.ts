import { useEffect, useState } from 'react';

import { todayCalendarDate } from '../../../shared/utils/todayCalendarDate';

const MIDNIGHT_MARGIN_MS = 1000;

function millisecondsToNextMidnight(now: Date): number {
  const nextMidnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1
  );
  return nextMidnight.getTime() - now.getTime() + MIDNIGHT_MARGIN_MS;
}

export function useLocalToday(): string {
  const [today, setToday] = useState(() => todayCalendarDate());

  useEffect(() => {
    const refresh = () => setToday(todayCalendarDate());
    const timer = setTimeout(refresh, millisecondsToNextMidnight(new Date()));
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [today]);

  return today;
}
