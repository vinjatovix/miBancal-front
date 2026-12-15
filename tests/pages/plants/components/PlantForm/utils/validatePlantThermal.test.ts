import { validatePlantThermal } from '../../../../../../src/pages/plants/components/PlantForm/utils/validatePlantThermal';
import { initialPlantFormState } from '../../../../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';
import type {
  PlantFormState,
  ThermalFormState,
  ThermalMilestoneFormItem
} from '../../../../../../src/pages/plants/components/PlantForm/types';

function milestone(
  overrides: Partial<ThermalMilestoneFormItem> = {}
): ThermalMilestoneFormItem {
  return {
    id: crypto.randomUUID(),
    milestone: 'harvest',
    targetGdd: '1200',
    fromEvent: 'sowing',
    description: '',
    approximate: false,
    ...overrides
  };
}

function validThermal(
  overrides: Partial<ThermalFormState> = {}
): ThermalFormState {
  return {
    baseTemperature: '10',
    upperCutoff: '',
    milestones: [milestone()],
    sources: [],
    ...overrides
  };
}

function validate(
  overrides: Partial<ThermalFormState> = {},
  thermalEnabled = true
): Record<string, string> {
  const state: PlantFormState = {
    ...initialPlantFormState(),
    thermalEnabled,
    thermal: validThermal(overrides)
  };
  return validatePlantThermal(state);
}

function sources(...texts: string[]) {
  return texts.map((text) => ({ id: crypto.randomUUID(), text }));
}

describe('validatePlantThermal', () => {
  it('accepts a valid profile with a decimal base', () => {
    expect(validate({ baseTemperature: '12.5' })).toEqual({});
  });

  it('skips every rule when the switch is off', () => {
    expect(validate({ baseTemperature: '', milestones: [] }, false)).toEqual(
      {}
    );
  });

  it.each(['', 'abc', '-5.1', '35.1'])(
    'flags the base temperature %j',
    (baseTemperature) => {
      expect(validate({ baseTemperature })).toHaveProperty('thermalBase');
    }
  );

  it.each(['-5', '35'])(
    'accepts the base temperature %s',
    (baseTemperature) => {
      expect(validate({ baseTemperature })).not.toHaveProperty('thermalBase');
    }
  );

  it.each([
    ['above 50', '50.1'],
    ['equal to the base', '10'],
    ['below the base', '9']
  ])('flags a cutoff %s', (_label, upperCutoff) => {
    expect(validate({ upperCutoff })).toHaveProperty('thermalCutoff');
  });

  it('accepts an empty cutoff', () => {
    expect(validate({ upperCutoff: '' })).not.toHaveProperty('thermalCutoff');
  });

  it.each([0, 4])('flags %d milestones', (count) => {
    const milestones = Array.from({ length: count }, () => milestone());

    expect(validate({ milestones })).toHaveProperty('thermalMilestones');
  });

  it('flags a repeated milestone name on the second one', () => {
    const errors = validate({
      milestones: [milestone(), milestone()]
    });

    expect(errors).toHaveProperty('thermalMilestone_1_name');
    expect(errors).not.toHaveProperty('thermalMilestone_0_name');
  });

  it.each(['0', '-3', ''])('flags the degree-days %j', (targetGdd) => {
    expect(validate({ milestones: [milestone({ targetGdd })] })).toHaveProperty(
      'thermalMilestone_0_gdd'
    );
  });

  it('flags an unknown origin event', () => {
    const fromEvent = 'emergence' as ThermalMilestoneFormItem['fromEvent'];

    expect(validate({ milestones: [milestone({ fromEvent })] })).toHaveProperty(
      'thermalMilestone_0_fromEvent'
    );
  });

  it.each([
    ['blank', '   '],
    ['too long', 'a'.repeat(2001)]
  ])('flags a %s description', (_label, description) => {
    expect(
      validate({ milestones: [milestone({ description })] })
    ).toHaveProperty('thermalMilestone_0_description');
  });

  it.each([
    ['blank', sources('  '), 'thermalSource_0'],
    ['too long', sources('a'.repeat(2001)), 'thermalSource_0'],
    [
      'repeated ignoring case and spaces',
      sources('cita', ' Cita '),
      'thermalSource_1'
    ]
  ])('flags a %s source', (_label, list, key) => {
    expect(validate({ sources: list })).toHaveProperty(key);
  });

  it('flags more than 200 sources', () => {
    const list = sources(
      ...Array.from({ length: 201 }, (_, index) => `Cita ${index}`)
    );

    expect(validate({ sources: list })).toHaveProperty('thermalSources');
  });
});
