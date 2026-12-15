import { renderHook, act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { usePlantFormState } from '../../../../../../src/pages/plants/components/PlantForm/hooks/usePlantFormState';
import { initialPlantFormState } from '../../../../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';

describe('usePlantFormState', () => {
  it('initializes with given initial state and isDirty as false', () => {
    const initial = initialPlantFormState();

    const { result } = renderHook(() => usePlantFormState(initial));

    expect(result.current.values).toEqual(initial);
    expect(result.current.isDirty).toBe(false);
    expect(result.current.errors).toEqual({});
  });

  it('updates field and sets isDirty to true', () => {
    const initial = initialPlantFormState();
    const { result } = renderHook(() => usePlantFormState(initial));

    act(() => {
      result.current.setField('primaryName', 'Tomate');
    });

    expect(result.current.values.primaryName).toBe('Tomate');
    expect(result.current.isDirty).toBe(true);
  });

  it('validates state and populates errors when invalid', () => {
    const initial = initialPlantFormState();
    const { result } = renderHook(() => usePlantFormState(initial));

    let isValid = true;
    act(() => {
      isValid = result.current.validate();
    });

    expect(isValid).toBe(false);
    expect(result.current.errors.primaryName).toBeDefined();
  });

  it('resets form to initial values and resets isDirty', () => {
    const initial = initialPlantFormState();
    const { result } = renderHook(() => usePlantFormState(initial));

    act(() => {
      result.current.setField('primaryName', 'Zanahoria');
    });
    expect(result.current.isDirty).toBe(true);

    act(() => {
      result.current.resetForm();
    });

    expect(result.current.values.primaryName).toBe('');
    expect(result.current.isDirty).toBe(false);
    expect(result.current.errors).toEqual({});
  });

  describe('anomalies', () => {
    it('passes the validation context to the validation', () => {
      const initial = {
        ...initialPlantFormState(),
        anomalies: ['mildiu', 'oidio', 'roya']
      };
      const { result } = renderHook(() => usePlantFormState(initial));

      act(() => {
        result.current.validate({
          originalAnomalies: ['mildiu', 'oidio'],
          retiredSlugs: new Set(['oidio'])
        });
      });

      expect(result.current.errors.anomaly_1).toBe(
        'Esta anomalía está retirada. Quítala antes de guardar.'
      );
    });

    it('clears every anomaly error when the list changes', () => {
      const { result } = renderHook(() =>
        usePlantFormState(initialPlantFormState())
      );
      act(() => {
        result.current.setErrors({
          anomalies: 'max',
          anomaly_0: 'retired',
          anomaly_3: 'retired',
          primaryName: 'required'
        });
      });

      act(() => {
        result.current.setField('anomalies', ['mildiu']);
      });

      expect(result.current.errors).toEqual({ primaryName: 'required' });
    });
  });

  describe('thermal profile', () => {
    function thermalState(baseTemperature: string, upperCutoff: string) {
      const initial = initialPlantFormState();
      return {
        ...initial,
        primaryName: 'Tomate',
        thermalEnabled: true,
        thermal: { ...initial.thermal, baseTemperature, upperCutoff }
      };
    }

    it('does not validate thermal changes before the first submit', () => {
      const { result } = renderHook(() =>
        usePlantFormState(thermalState('40', '9'))
      );

      act(() => {
        result.current.setField('thermal', {
          ...result.current.values.thermal,
          baseTemperature: '41'
        });
      });

      expect(result.current.errors).toEqual({});
    });

    function nonThermalErrors(errors: Record<string, string>) {
      return Object.fromEntries(
        Object.entries(errors).filter(([key]) => !key.startsWith('thermal'))
      );
    }

    it('clears the thermal errors live once fixed after a failed submit', () => {
      const { result } = renderHook(() =>
        usePlantFormState(thermalState('40', '9'))
      );
      act(() => {
        result.current.validate();
      });

      act(() => {
        result.current.setField('thermal', {
          ...result.current.values.thermal,
          baseTemperature: '8'
        });
      });

      expect(result.current.errors).not.toHaveProperty('thermalBase');
      expect(result.current.errors).not.toHaveProperty('thermalCutoff');
    });

    it('raises the thermal errors live and keeps the others after a failed submit', () => {
      const { result } = renderHook(() =>
        usePlantFormState(thermalState('8', '9'))
      );
      act(() => {
        result.current.validate();
      });
      const otherErrors = nonThermalErrors(result.current.errors);

      act(() => {
        result.current.setField('thermal', {
          ...result.current.values.thermal,
          baseTemperature: '40'
        });
      });

      expect(result.current.errors).toHaveProperty('thermalBase');
      expect(result.current.errors).toHaveProperty('thermalCutoff');
      expect(nonThermalErrors(result.current.errors)).toEqual(otherErrors);
    });

    it('drops every thermal error when the switch is turned off', () => {
      const { result } = renderHook(() =>
        usePlantFormState(thermalState('40', '9'))
      );
      act(() => {
        result.current.validate();
      });

      act(() => {
        result.current.setField('thermalEnabled', false);
      });

      expect(
        Object.keys(result.current.errors).filter((key) =>
          key.startsWith('thermal')
        )
      ).toEqual([]);
    });
  });
});
