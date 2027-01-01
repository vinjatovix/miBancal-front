import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import { t } from '../../../../src/i18n/core/t';
import type { AgendaGroup } from '../../../../src/pages/reminders/utils/agendaGroups';
import {
  agendaGroupTitle,
  bedOptionLabel,
  cropGroupLabel,
  cropOptionLabel,
  formatResolvedAt,
  pestLabel,
  plantCountText,
  plantOptionLabel,
  plantSetLabel,
  reminderCauseText,
  reminderCropsText,
  reminderDeferralText,
  reminderErrorText,
  reminderResolutionText,
  reminderStatusKey,
  reminderTargetKey,
  reminderTargetText,
  reminderTypeKey,
  resolveReminderCrops
} from '../../../../src/pages/reminders/utils/reminderTexts';
import { REMINDER_WRITES } from '../../../../src/pages/reminders/utils/reminderWriteErrors';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';
import {
  buildCropGroup,
  buildCropOption
} from '../../../fixtures/reminders/buildCropOption';
import {
  LETTUCE_PLANT_ID,
  SECOND_TOMATO_CROP_ID
} from '../../../fixtures/reminders/buildGardenBed';
import { REMINDER_CROP_ID } from '../../../fixtures/reminders/buildReminder';

const TODAY_ISO = '2026-12-09';

describe('reminderTypeKey', () => {
  it.each([
    ['watering', 'Riego'],
    ['fertilization', 'Abonado'],
    ['pruning', 'Poda'],
    ['treatment', 'Tratamiento'],
    ['rotation', 'Rotación'],
    ['harvest', 'Cosecha'],
    ['transplant', 'Trasplante'],
    ['unknown', 'Tipo no disponible']
  ] as const)('names the %s type', (type, label) => {
    expect(t(reminderTypeKey(type))).toBe(label);
  });
});

describe('reminderStatusKey', () => {
  it.each([
    ['pending', 'Pendiente'],
    ['completed', 'Completado'],
    ['dismissed', 'Descartado'],
    ['unknown', 'Estado no disponible']
  ] as const)('names the %s status', (status, label) => {
    expect(t(reminderStatusKey(status))).toBe(label);
  });
});

describe('reminderTargetKey', () => {
  it.each([
    ['bed', 'Todo el bancal'],
    ['crop', 'Un cultivo'],
    ['plant', 'Una planta']
  ] as const)('names the %s choice', (target, label) => {
    expect(t(reminderTargetKey(target))).toBe(label);
  });
});

describe('plantCountText', () => {
  it.each([
    [1, '1 planta'],
    [14, '14 plantas']
  ])('counts %i', (count, text) => {
    expect(plantCountText(count)).toBe(text);
  });
});

describe('cropGroupLabel', () => {
  it('names the plant and the variety and counts the plants', () => {
    const group = buildCropGroup([
      buildCropOption(),
      buildCropOption({ id: SECOND_TOMATO_CROP_ID })
    ]);

    expect(cropGroupLabel(group)).toBe('tomate · San Marzano · 2 plantas');
  });

  it('leaves the variety out when there is none', () => {
    const group = buildCropGroup([buildCropOption({ variety: undefined })]);

    expect(cropGroupLabel(group)).toBe('tomate · 1 planta');
  });
});

describe('plantOptionLabel', () => {
  it('numbers the plant and gives its sowing day', () => {
    expect(plantOptionLabel(buildCropOption(), 3, '2026-12-09')).toBe(
      'Planta 3 · sembrada el 1 de octubre'
    );
  });
});

describe('plantSetLabel', () => {
  it('lists each plant name once and counts every plant', () => {
    expect(plantSetLabel(['zanahoria', 'cebolla', 'zanahoria'], 3)).toBe(
      'zanahoria, cebolla · 3 plantas'
    );
  });

  it('lists three names at most', () => {
    expect(plantSetLabel(['ajo', 'cebolla', 'puerro', 'zanahoria'], 5)).toBe(
      'ajo, cebolla, puerro y 1 más · 5 plantas'
    );
  });

  it('only counts when no name is known', () => {
    expect(plantSetLabel([], 14)).toBe('14 plantas');
  });
});

describe('reminderCropsText', () => {
  const lettuce = buildCropOption({
    id: SECOND_TOMATO_CROP_ID,
    plantId: LETTUCE_PLANT_ID,
    plantName: 'lechuga',
    variety: undefined
  });

  it('describes a single plant like a crop option', () => {
    expect(
      reminderCropsText(
        { plantInstanceIds: [REMINDER_CROP_ID] },
        [buildCropOption()],
        '2026-12-09'
      )
    ).toBe('tomate · San Marzano · sembrado el 1 de octubre');
  });

  it('falls back when the single plant is gone', () => {
    expect(
      reminderCropsText({ plantInstanceIds: [REMINDER_CROP_ID] }, [], TODAY_ISO)
    ).toBe('Cultivo no disponible');
  });

  it('names and counts a set of plants', () => {
    expect(
      reminderCropsText(
        { plantInstanceIds: [REMINDER_CROP_ID, SECOND_TOMATO_CROP_ID, 'gone'] },
        [buildCropOption(), lettuce],
        TODAY_ISO
      )
    ).toBe('tomate, lechuga · 3 plantas');
  });
});

describe('reminderTargetText', () => {
  const tomato = buildCropOption();
  const secondTomato = buildCropOption({ id: SECOND_TOMATO_CROP_ID });
  const lettuce = buildCropOption({
    id: SECOND_TOMATO_CROP_ID,
    plantId: LETTUCE_PLANT_ID
  });

  it.each([
    ['the whole bed', 'bed', [], [], 'Todo el bancal'],
    ['one plant', 'crops', ['a'], [tomato], 'Una planta'],
    ['one crop', 'crops', ['a', 'b'], [tomato, secondTomato], 'Un cultivo'],
    ['mixed plants', 'crops', ['a', 'b'], [tomato, lettuce], 'Varias plantas'],
    ['an unknown scope', 'unknown', [], [], 'No disponible']
  ] as const)('names %s', (_case, scope, ids, crops, label) => {
    expect(reminderTargetText({ scope, plantInstanceIds: ids }, crops)).toBe(
      label
    );
  });
});

describe('resolveReminderCrops', () => {
  it('keeps the known crops in the set order', () => {
    const tomato = buildCropOption();
    const secondTomato = buildCropOption({ id: SECOND_TOMATO_CROP_ID });
    const cropsById = new Map([
      [tomato.id, tomato],
      [secondTomato.id, secondTomato]
    ]);

    expect(
      resolveReminderCrops(
        [SECOND_TOMATO_CROP_ID, 'gone', REMINDER_CROP_ID],
        cropsById
      )
    ).toEqual([secondTomato, tomato]);
  });
});

describe('formatResolvedAt', () => {
  let previousTimeZone: string | undefined;

  beforeEach(() => {
    previousTimeZone = process.env.TZ;
  });

  afterEach(() => {
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  });

  it('formats the closing instant with a short month', () => {
    process.env.TZ = 'Europe/Madrid';

    expect(formatResolvedAt('2026-12-09T08:30:00.000Z')).toBe('9 dic 2026');
  });

  it('formats the closing instant in the device time zone', () => {
    process.env.TZ = 'America/Los_Angeles';

    expect(formatResolvedAt('2026-12-09T02:00:00.000Z')).toBe('8 dic 2026');
  });

  it('returns the value unchanged when it is not a date', () => {
    expect(formatResolvedAt('sin fecha')).toBe('sin fecha');
  });
});

describe('agendaGroupTitle', () => {
  const today = '2026-12-09';

  it.each<[AgendaGroup, string]>([
    [{ kind: 'overdue', key: 'overdue', items: [] }, 'Vencidos'],
    [{ kind: 'today', key: 'day-2026-12-09', date: today, items: [] }, 'Hoy'],
    [
      {
        kind: 'day',
        key: 'day-2026-12-10',
        date: '2026-12-10',
        isTomorrow: true,
        items: []
      },
      'Mañana'
    ],
    [
      {
        kind: 'day',
        key: 'day-2026-12-12',
        date: '2026-12-12',
        isTomorrow: false,
        items: []
      },
      'sábado, 12 de diciembre'
    ]
  ])('titles the %o group', (group, title) => {
    expect(agendaGroupTitle(group, today)).toBe(title);
  });
});

describe('bedOptionLabel', () => {
  it('adds the location to the bed name', () => {
    expect(
      bedOptionLabel({ id: 'b1', name: 'Bancal Sur', locationName: 'Huerto' })
    ).toBe('Bancal Sur · Huerto');
  });

  it('shows only the bed name without a location', () => {
    expect(bedOptionLabel({ id: 'b1', name: 'Bancal Sur' })).toBe('Bancal Sur');
  });
});

describe('cropOptionLabel', () => {
  const crop = buildCropOption({ plantName: 'Tomate' });

  it('names the plant, the variety and the sowing day', () => {
    expect(cropOptionLabel(crop, '2026-12-09')).toBe(
      'Tomate · San Marzano · sembrado el 1 de octubre'
    );
  });

  it('leaves the variety out when there is none', () => {
    expect(cropOptionLabel({ ...crop, variety: undefined }, '2026-12-09')).toBe(
      'Tomate · sembrado el 1 de octubre'
    );
  });

  it('falls back when the plant is not in the catalog', () => {
    expect(
      cropOptionLabel({ ...crop, plantName: undefined }, '2027-01-02')
    ).toBe(
      'Planta no disponible · San Marzano · sembrado el 1 de octubre de 2026'
    );
  });
});

describe('reminderErrorText', () => {
  it.each([
    [
      'PreconditionFailedError',
      new PreconditionFailedError(),
      'Este recordatorio cambió mientras tanto. Ya ves la versión actual: revísala y vuelve a intentarlo.'
    ],
    [
      'ApiError 412',
      new ApiError('Precondition Failed', 412),
      'Este recordatorio cambió mientras tanto. Ya ves la versión actual: revísala y vuelve a intentarlo.'
    ],
    [
      'ApiError 404',
      new ApiError('Not Found', 404),
      'Este recordatorio ya no existe.'
    ],
    [
      'ApiError 409',
      new ApiError('typeLocked', 409),
      'No puedes cambiar el tipo: lo creó la app o está enlazado a una plaga o enfermedad.'
    ],
    [
      'standard Error',
      new Error('Mensaje personalizado'),
      'Mensaje personalizado'
    ],
    ['unknown non-error', null, 'No hemos podido actualizar el recordatorio.']
  ])('maps %s to friendly text', (_label, error, expected) => {
    expect(reminderErrorText(error, REMINDER_WRITES.update)).toBe(expected);
  });

  it.each([
    [
      REMINDER_WRITES.update,
      'No puedes cambiar este recordatorio: alguna de sus plantas está en un huerto que no se comparte contigo.'
    ],
    [
      REMINDER_WRITES.delete,
      'No puedes borrar este recordatorio: lo creó otra persona o alguna de sus plantas está en un huerto que no se comparte contigo.'
    ]
  ])('explains a refused %s', (operation, expected) => {
    expect(reminderErrorText(new ApiError('Forbidden', 403), operation)).toBe(
      expected
    );
  });
});

describe('pestLabel', () => {
  it('returns catalog name when present', () => {
    expect(pestLabel('mildiu', 'Mildiu de la patata')).toBe(
      'Mildiu de la patata'
    );
  });

  it('returns slug when not in catalog', () => {
    expect(pestLabel('oruga-del-tomate')).toBe('oruga-del-tomate');
  });

  it('returns default text when slug is absent', () => {
    expect(pestLabel()).toBe('una plaga o enfermedad');
  });
});

describe('reminderCauseText', () => {
  it('returns undefined when cause is undefined', () => {
    expect(reminderCauseText(undefined, 'Mildiu')).toBeUndefined();
  });

  it('formats emergence window cause', () => {
    expect(
      reminderCauseText(
        { kind: 'anomalyRisk', outlookEntry: 'emergenceWindow' },
        'Mildiu'
      )
    ).toBe('Lo sugiere la app porque empieza la época de Mildiu.');
  });

  it('formats weather risk cause', () => {
    expect(
      reminderCauseText(
        { kind: 'anomalyRisk', outlookEntry: 'weatherRisk' },
        'Mildiu'
      )
    ).toBe('Lo sugiere la app porque el tiempo favorece Mildiu.');
  });

  it('formats unknown outlook entry cause', () => {
    expect(
      reminderCauseText(
        { kind: 'anomalyRisk', outlookEntry: 'unknown' },
        'Mildiu'
      )
    ).toBe('Lo sugiere la app por Mildiu. Detalle no disponible.');
  });

  it('formats follow-up cause', () => {
    expect(reminderCauseText({ kind: 'followUp' }, 'Mildiu')).toBe(
      'Lo sugiere la app para seguir una tarea anterior.'
    );
  });

  it('formats unknown cause kind', () => {
    expect(reminderCauseText({ kind: 'unknown' }, 'Mildiu')).toBe(
      'Lo sugiere la app. Motivo no disponible.'
    );
  });
});

describe('reminderDeferralText', () => {
  it('returns undefined when deferral is undefined', () => {
    expect(reminderDeferralText(undefined, '2026-12-09')).toBeUndefined();
  });

  it('formats rain deferral', () => {
    expect(
      reminderDeferralText(
        { reason: 'rain', originalDate: '2026-12-08' },
        '2026-12-09'
      )
    ).toBe('Movido por lluvia desde el 8 de diciembre.');
  });

  it('formats unknown deferral reason', () => {
    expect(
      reminderDeferralText(
        { reason: 'unknown', originalDate: '2026-12-08' },
        '2026-12-09'
      )
    ).toBe('Movido por la app desde el 8 de diciembre. Motivo no disponible.');
  });
});

describe('reminderResolutionText', () => {
  it('returns undefined when resolution code is undefined', () => {
    expect(reminderResolutionText()).toBeUndefined();
  });

  it.each([
    ['actionLogged', 'Lo cerró la app: ya registraste esta tarea.'],
    ['anomalyRecovered', 'Lo cerró la app: el cultivo se ha recuperado.'],
    ['instanceRemoved', 'Lo cerró la app: el cultivo se retiró.'],
    ['bedRemoved', 'Lo cerró la app: el bancal se retiró.'],
    ['bedEmptied', 'Lo cerró la app: el bancal se quedó vacío.'],
    ['riskSubsided', 'Lo cerró la app: ya pasaron las condiciones favorables.'],
    ['unknown', 'Lo cerró la app. Motivo no disponible.']
  ] as const)('formats %s resolution code', (code, expected) => {
    expect(reminderResolutionText(code)).toBe(expected);
  });
});
