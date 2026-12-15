import { validatePlantAnomalies } from '../../../../../../src/pages/plants/components/PlantForm/utils/validatePlantAnomalies';
import { initialPlantFormState } from '../../../../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';

function slugs(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `anomalia-${index}`);
}

describe('validatePlantAnomalies', () => {
  it('flags a list longer than 200', () => {
    const errors = validatePlantAnomalies({
      ...initialPlantFormState(),
      anomalies: slugs(201)
    });

    expect(errors.anomalies).toBe('Has llegado al máximo de 200');
  });

  it('accepts exactly 200 anomalies', () => {
    const errors = validatePlantAnomalies({
      ...initialPlantFormState(),
      anomalies: slugs(200)
    });

    expect(errors).toEqual({});
  });

  describe('with retired anomalies', () => {
    const context = {
      originalAnomalies: ['mildiu', 'oidio'],
      retiredSlugs: new Set(['oidio'])
    };

    function validateWith(anomalies: string[]) {
      return validatePlantAnomalies(
        { ...initialPlantFormState(), anomalies },
        context
      );
    }

    it('does not block an unchanged list', () => {
      expect(validateWith(['mildiu', 'oidio'])).toEqual({});
    });

    it('flags the retired anomaly at its index when the list changed', () => {
      expect(validateWith(['mildiu', 'oidio', 'roya'])).toEqual({
        anomaly_1: 'Esta anomalía está retirada. Quítala antes de guardar.'
      });
    });

    it('does not block once the retired anomaly is removed', () => {
      expect(validateWith(['mildiu', 'roya'])).toEqual({});
    });
  });
});
