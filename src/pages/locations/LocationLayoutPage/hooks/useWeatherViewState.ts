import { useCallback, useMemo, useState } from 'react';

import {
  shiftCivilDate,
  todayCivilDate
} from '../../../../services/weatherQuery';
import type { WeatherHistoryRange } from '../../../../types/Weather/Weather';

export type LocationViewTab = 'plano' | 'clima' | 'plagas';
export type WeatherSubview = 'forecast' | 'history';
export type WeatherDisplayMode = 'table' | 'chart';

export const DEFAULT_FORECAST_DAYS = 7;
export const HISTORY_DEFAULT_SPAN_DAYS = 7;

export interface UseWeatherViewStateReturn {
  readonly activeTab: LocationViewTab;
  readonly setActiveTab: (tab: LocationViewTab) => void;
  readonly subview: WeatherSubview;
  readonly setSubview: (subview: WeatherSubview) => void;
  readonly forecastDays: number;
  readonly setForecastDays: (days: number) => void;
  readonly displayMode: WeatherDisplayMode;
  readonly setDisplayMode: (mode: WeatherDisplayMode) => void;
  readonly historyRange: WeatherHistoryRange;
  readonly setHistoryRange: (range: WeatherHistoryRange) => void;
}

function buildDefaultHistoryRange(): WeatherHistoryRange {
  const to = todayCivilDate();
  return { from: shiftCivilDate(to, -HISTORY_DEFAULT_SPAN_DAYS), to };
}

export function useWeatherViewState(): UseWeatherViewStateReturn {
  const [activeTab, setActiveTab] = useState<LocationViewTab>('plano');
  const [subview, setSubview] = useState<WeatherSubview>('forecast');
  const [forecastDays, setForecastDays] = useState(DEFAULT_FORECAST_DAYS);
  const [displayMode, setDisplayMode] = useState<WeatherDisplayMode>('table');
  const [historyRange, setHistoryRange] = useState<WeatherHistoryRange>(
    buildDefaultHistoryRange
  );

  const setActiveTabStable = useCallback(
    (tab: LocationViewTab) => setActiveTab(tab),
    []
  );

  return useMemo(
    () => ({
      activeTab,
      setActiveTab: setActiveTabStable,
      subview,
      setSubview,
      forecastDays,
      setForecastDays,
      displayMode,
      setDisplayMode,
      historyRange,
      setHistoryRange
    }),
    [
      activeTab,
      setActiveTabStable,
      subview,
      forecastDays,
      displayMode,
      historyRange
    ]
  );
}
