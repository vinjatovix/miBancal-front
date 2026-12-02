import { useCallback, useState } from 'react';

import {
  WEATHER_VARIABLES,
  type WeatherVariable
} from '../../../../types/Weather/Weather';

export const DEFAULT_WEATHER_VARIABLES: readonly WeatherVariable[] = [
  'et0',
  'relativeHumidity',
  'wind'
];

export function getWeatherVariableStorageKey(locationId: string): string {
  return `agro_weather_variables_${locationId}`;
}

function parseStoredVariables(
  raw: string | null
): readonly WeatherVariable[] | null {
  if (raw === null) {
    return null;
  }
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return null;
    }
    return parsed.filter(
      (id: unknown): id is WeatherVariable =>
        typeof id === 'string' &&
        WEATHER_VARIABLES.includes(id as WeatherVariable)
    );
  } catch {
    return null;
  }
}

function resolveInitialVariables(
  locationId?: string
): readonly WeatherVariable[] {
  if (!locationId || locationId.trim() === '') {
    return DEFAULT_WEATHER_VARIABLES;
  }
  try {
    const raw = window.localStorage.getItem(
      getWeatherVariableStorageKey(locationId)
    );
    return parseStoredVariables(raw) ?? DEFAULT_WEATHER_VARIABLES;
  } catch {
    return DEFAULT_WEATHER_VARIABLES;
  }
}

export interface WeatherVariableSelectionState {
  readonly selectedVariables: readonly WeatherVariable[];
  readonly toggleVariable: (variable: WeatherVariable) => void;
  readonly clearVariables: () => void;
  readonly resetToDefault: () => void;
  readonly isSelected: (variable: WeatherVariable) => boolean;
}

export function useWeatherVariableSelection(
  locationId?: string
): WeatherVariableSelectionState {
  const [selectedVariables, setSelectedVariables] = useState<
    readonly WeatherVariable[]
  >(() => resolveInitialVariables(locationId));

  const persist = useCallback(
    (next: readonly WeatherVariable[]) => {
      if (!locationId || locationId.trim() === '') {
        return;
      }
      try {
        window.localStorage.setItem(
          getWeatherVariableStorageKey(locationId),
          JSON.stringify(next)
        );
      } catch {
        // storage quota or disabled; state is kept in memory
      }
    },
    [locationId]
  );

  const toggleVariable = useCallback(
    (variable: WeatherVariable) => {
      setSelectedVariables((prev) => {
        const next = prev.includes(variable)
          ? prev.filter((id) => id !== variable)
          : [...prev, variable];
        persist(next);
        return next;
      });
    },
    [persist]
  );

  const clearVariables = useCallback(() => {
    const next: readonly WeatherVariable[] = [];
    setSelectedVariables(next);
    persist(next);
  }, [persist]);

  const resetToDefault = useCallback(() => {
    setSelectedVariables(DEFAULT_WEATHER_VARIABLES);
    persist(DEFAULT_WEATHER_VARIABLES);
  }, [persist]);

  const isSelected = useCallback(
    (variable: WeatherVariable) => selectedVariables.includes(variable),
    [selectedVariables]
  );

  return {
    selectedVariables,
    toggleVariable,
    clearVariables,
    resetToDefault,
    isSelected
  };
}
