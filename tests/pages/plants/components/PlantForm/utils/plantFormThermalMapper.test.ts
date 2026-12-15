import {
  buildCreateThermal,
  buildUpdateThermal,
  emptyThermalForm,
  normalizeThermal,
  thermalEquals,
  thermalToFormState,
  toThermalPayload
} from '../../../../../../src/pages/plants/components/PlantForm/utils/plantFormThermalMapper';
import { initialPlantFormState } from '../../../../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';
import type {
  PlantFormState,
  ThermalFormState
} from '../../../../../../src/pages/plants/components/PlantForm/types';
import type { PlantThermal } from '../../../../../../src/types/Plants/PlantThermal';
import {
  buildPlant,
  buildPlantWithThermal
} from '../../../../../fixtures/plants/buildPlant';

const FULL_PROFILE: PlantThermal = {
  baseTemperature: 10,
  upperCutoff: 30,
  milestones: [
    {
      milestone: 'harvest',
      targetGdd: 1200,
      fromEvent: 'transplant',
      approximate: true,
      description: 'Ciclo medio'
    },
    { milestone: 'flowering', targetGdd: 650.5, fromEvent: 'sowing' }
  ],
  sources: ['Cita A', 'Cita B']
};

function formOf(thermal: PlantThermal): ThermalFormState {
  return thermalToFormState(thermal);
}

function stateWith(
  thermal: ThermalFormState,
  thermalEnabled = true
): PlantFormState {
  return { ...initialPlantFormState(), thermalEnabled, thermal };
}

describe('plantFormThermalMapper', () => {
  it('starts with one empty harvest milestone, no cutoff and no sources', () => {
    const form = emptyThermalForm();

    expect(form.baseTemperature).toBe('');
    expect(form.upperCutoff).toBe('');
    expect(form.sources).toEqual([]);
    expect(form.milestones).toHaveLength(1);
    expect(form.milestones[0]).toMatchObject({
      milestone: 'harvest',
      fromEvent: 'sowing',
      targetGdd: '',
      description: '',
      approximate: false
    });
  });

  it('turns a profile into strings with unique ids', () => {
    const form = formOf(FULL_PROFILE);

    expect(form.baseTemperature).toBe('10');
    expect(form.upperCutoff).toBe('30');
    expect(form.milestones.map((m) => m.targetGdd)).toEqual(['1200', '650.5']);
    expect(form.sources.map((source) => source.text)).toEqual([
      'Cita A',
      'Cita B'
    ]);
    const ids = [...form.milestones, ...form.sources].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('trims texts and omits empty optional values in the payload', () => {
    const form: ThermalFormState = {
      baseTemperature: '8',
      upperCutoff: '',
      milestones: [
        {
          id: 'm1',
          milestone: 'maturity',
          targetGdd: '900',
          fromEvent: 'sowing',
          description: '   ',
          approximate: false
        },
        {
          id: 'm2',
          milestone: 'harvest',
          targetGdd: '1000',
          fromEvent: 'transplant',
          description: '  Tardía  ',
          approximate: true
        }
      ],
      sources: [{ id: 's1', text: '  Cita  ' }]
    };

    expect(toThermalPayload(form)).toEqual({
      baseTemperature: 8,
      milestones: [
        { milestone: 'maturity', targetGdd: 900, fromEvent: 'sowing' },
        {
          milestone: 'harvest',
          targetGdd: 1000,
          fromEvent: 'transplant',
          description: 'Tardía',
          approximate: true
        }
      ],
      sources: ['Cita']
    });
    expect(toThermalPayload({ ...form, sources: [] })).not.toHaveProperty(
      'sources'
    );
  });

  it('round-trips a profile to an equal payload', () => {
    expect(
      thermalEquals(
        toThermalPayload(formOf(FULL_PROFILE)),
        normalizeThermal(FULL_PROFILE)
      )
    ).toBe(true);
  });

  describe('buildCreateThermal', () => {
    it('omits the profile when the switch is off', () => {
      expect(
        buildCreateThermal(stateWith(formOf(FULL_PROFILE), false))
      ).toBeUndefined();
    });

    it('sends the whole profile when the switch is on', () => {
      expect(buildCreateThermal(stateWith(formOf(FULL_PROFILE)))).toEqual(
        FULL_PROFILE
      );
    });
  });

  describe('buildUpdateThermal', () => {
    const original = buildPlantWithThermal(FULL_PROFILE);

    it('omits an unchanged profile', () => {
      expect(
        buildUpdateThermal(stateWith(formOf(FULL_PROFILE)), original)
      ).toBeUndefined();
    });

    it('sends null when the switch is turned off over a stored profile', () => {
      expect(
        buildUpdateThermal(stateWith(formOf(FULL_PROFILE), false), original)
      ).toBeNull();
    });

    it('omits the profile when switched off without a stored one', () => {
      expect(
        buildUpdateThermal(stateWith(emptyThermalForm(), false), buildPlant())
      ).toBeUndefined();
    });

    it('sends the modified profile', () => {
      const form = formOf(FULL_PROFILE);

      expect(
        buildUpdateThermal(
          stateWith({ ...form, baseTemperature: '9' }),
          original
        )
      ).toEqual({ ...FULL_PROFILE, baseTemperature: 9 });
    });

    it('sends null for the cutoff and the sources only when they were stored', () => {
      const cleared = {
        ...formOf(FULL_PROFILE),
        upperCutoff: '',
        sources: []
      };
      const withoutOptional = buildPlantWithThermal({
        baseTemperature: 10,
        milestones: [
          { milestone: 'harvest', targetGdd: 500, fromEvent: 'sowing' }
        ]
      });

      expect(buildUpdateThermal(stateWith(cleared), original)).toEqual({
        baseTemperature: 10,
        milestones: FULL_PROFILE.milestones,
        upperCutoff: null,
        sources: null
      });
      expect(buildUpdateThermal(stateWith(cleared), withoutOptional)).toEqual({
        baseTemperature: 10,
        milestones: FULL_PROFILE.milestones
      });
    });

    it('sends null sources when only the stored sources are cleared', () => {
      const withoutSources = { ...formOf(FULL_PROFILE), sources: [] };

      expect(buildUpdateThermal(stateWith(withoutSources), original)).toEqual({
        baseTemperature: 10,
        upperCutoff: 30,
        milestones: FULL_PROFILE.milestones,
        sources: null
      });
    });

    it('sends a new profile without the sources key when it has none', () => {
      const withoutSources = { ...formOf(FULL_PROFILE), sources: [] };

      const result = buildUpdateThermal(
        stateWith(withoutSources),
        buildPlant()
      );

      expect(result).toEqual({
        baseTemperature: 10,
        upperCutoff: 30,
        milestones: FULL_PROFILE.milestones
      });
      expect(result).not.toHaveProperty('sources');
    });
  });
});
