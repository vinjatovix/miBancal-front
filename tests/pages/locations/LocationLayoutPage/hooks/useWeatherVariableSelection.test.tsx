import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_WEATHER_VARIABLES,
  getWeatherVariableStorageKey,
  useWeatherVariableSelection
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useWeatherVariableSelection';

describe('useWeatherVariableSelection', () => {
  const locationId = 'loc-test-123';
  const storageKey = getWeatherVariableStorageKey(locationId);

  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    window.localStorage.clear();
    vi.restoreAllMocks();
  });

  it('starts with curated default variables when nothing is stored', () => {
    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.selectedVariables).toEqual(DEFAULT_WEATHER_VARIABLES);
  });

  it('restores stored variables from localStorage', () => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(['et0', 'soilTemperature'])
    );

    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.selectedVariables).toEqual([
      'et0',
      'soilTemperature'
    ]);
  });

  it('restores an empty selection when user intentionally cleared it', () => {
    window.localStorage.setItem(storageKey, JSON.stringify([]));

    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.selectedVariables).toEqual([]);
  });

  it('discards unknown variable ids from storage tolerantly', () => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(['et0', 'unknown_variable', 'moon', 123])
    );

    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.selectedVariables).toEqual(['et0', 'moon']);
  });

  it('falls back to default variables when stored JSON is invalid', () => {
    window.localStorage.setItem(storageKey, '{not:json}');

    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.selectedVariables).toEqual(DEFAULT_WEATHER_VARIABLES);
  });

  it('falls back to default variables when localStorage.getItem throws', () => {
    vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
      throw new Error('Access denied');
    });

    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.selectedVariables).toEqual(DEFAULT_WEATHER_VARIABLES);
  });

  it('persists changes when toggling an inactive variable on', async () => {
    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    act(() => {
      result.current.toggleVariable('moon');
    });

    await waitFor(() => {
      expect(result.current.selectedVariables).toContain('moon');
      expect(window.localStorage.getItem(storageKey)).toBe(
        JSON.stringify([...DEFAULT_WEATHER_VARIABLES, 'moon'])
      );
    });
  });

  it('persists changes when toggling an active variable off', async () => {
    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    act(() => {
      result.current.toggleVariable('et0');
    });

    await waitFor(() => {
      expect(result.current.selectedVariables).not.toContain('et0');
      expect(window.localStorage.getItem(storageKey)).toBe(
        JSON.stringify(['relativeHumidity', 'wind'])
      );
    });
  });

  it('persists an empty array when clearing variables', async () => {
    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    act(() => {
      result.current.clearVariables();
    });

    await waitFor(() => {
      expect(result.current.selectedVariables).toEqual([]);
      expect(window.localStorage.getItem(storageKey)).toBe(JSON.stringify([]));
    });
  });

  it('resets to default variables and persists', async () => {
    window.localStorage.setItem(storageKey, JSON.stringify(['moon']));
    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    act(() => {
      result.current.resetToDefault();
    });

    await waitFor(() => {
      expect(result.current.selectedVariables).toEqual(
        DEFAULT_WEATHER_VARIABLES
      );
      expect(window.localStorage.getItem(storageKey)).toBe(
        JSON.stringify(DEFAULT_WEATHER_VARIABLES)
      );
    });
  });

  it('does not throw when localStorage.setItem throws on update', async () => {
    vi.spyOn(window.localStorage, 'setItem').mockImplementation(() => {
      throw new Error('Quota exceeded');
    });

    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    act(() => {
      result.current.toggleVariable('moon');
    });

    await waitFor(() => {
      expect(result.current.selectedVariables).toContain('moon');
    });
  });

  it('checks if a variable is selected correctly', () => {
    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.isSelected('et0')).toBe(true);
    expect(result.current.isSelected('moon')).toBe(false);
  });

  it('preserves forecast-exclusive variables in superset across history view filtering', () => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify(['et0', 'precipitationProbability', 'leafWetness', 'wind'])
    );

    const { result } = renderHook(() =>
      useWeatherVariableSelection(locationId)
    );

    expect(result.current.selectedVariables).toEqual([
      'et0',
      'precipitationProbability',
      'leafWetness',
      'wind'
    ]);
  });
});
