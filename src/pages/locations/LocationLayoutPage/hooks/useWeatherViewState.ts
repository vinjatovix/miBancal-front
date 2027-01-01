import { useCallback, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';

import {
  shiftCivilDate,
  todayCivilDate
} from '../../../../services/weatherQuery';
import type { WeatherHistoryRange } from '../../../../types/Weather/Weather';
import {
  LOCATION_VIEW_TABS,
  resolveLocationViewTab,
  type LocationViewTab
} from './locationTabNavigation';

export const WEATHER_SUBVIEWS = {
  forecast: 'forecast',
  history: 'history'
} as const;

export type WeatherSubview =
  (typeof WEATHER_SUBVIEWS)[keyof typeof WEATHER_SUBVIEWS];

export const WEATHER_DISPLAY_MODES = {
  table: 'table',
  chart: 'chart'
} as const;

export type WeatherDisplayMode =
  (typeof WEATHER_DISPLAY_MODES)[keyof typeof WEATHER_DISPLAY_MODES];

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
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = resolveLocationViewTab(searchParams.get('tab'));

  const [subview, setSubview] = useState<WeatherSubview>(
    WEATHER_SUBVIEWS.forecast
  );
  const [forecastDays, setForecastDays] = useState(DEFAULT_FORECAST_DAYS);
  const [displayMode, setDisplayMode] = useState<WeatherDisplayMode>(
    WEATHER_DISPLAY_MODES.table
  );
  const [historyRange, setHistoryRange] = useState<WeatherHistoryRange>(
    buildDefaultHistoryRange
  );

  const setActiveTabStable = useCallback(
    (tab: LocationViewTab) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev);
        if (tab === LOCATION_VIEW_TABS.plan) {
          next.delete('tab');
        } else {
          next.set('tab', tab);
        }
        return next;
      });
    },
    [setSearchParams]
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
