import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import {
  cropGroupText,
  cropText,
  DELETE_BUTTON_KEYS,
  DELETE_SUMMARY_KEYS,
  logBedOptionLabel,
  logEntryName,
  logEntrySentence,
  logSubjectName,
  plantOptionText
} from '../../../../src/pages/cultivationLog/utils/cultivationLogTexts';
import { cropSetSubjectText } from '../../../../src/pages/cultivationLog/utils/logCropSet';
import {
  bedNameText,
  speciesText
} from '../../../../src/pages/cultivationLog/utils/logNameTexts';
import {
  NAME_STATUSES,
  type LogCrop
} from '../../../../src/pages/cultivationLog/utils/logGarden';
import {
  buildCropHandoverEntry,
  buildHandoverEntry,
  LOG_CROP_ID,
  LOG_RETIRED_CROP_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildLogCropInstance,
  buildLogIndex
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildLogEntryView } from '../../../fixtures/cultivationLog/buildLogEntryView';
import { buildCropHistoryEntry } from '../../../fixtures/plantInstances/buildCropHistoryEntry';

const TODAY = '2026-12-09';
const index = buildLogIndex({ kept: [buildCropHistoryEntry()] });

function cropOf(id: string, source = index): LogCrop {
  const crop = source.cropsById.get(id);
  if (!crop) throw new Error(`crop ${id} is not in the garden`);
  return crop;
}

describe('cropText', () => {
  it('names an active crop by plant, variety and sowing day', () => {
    expect(
      cropText(
        { status: NAME_STATUSES.found, value: cropOf(LOG_CROP_ID) },
        TODAY
      )
    ).toBe('Tomate · Cherry · sembrado el 3 de abril');
  });

  it('names a retired crop by plant and sowing day', () => {
    expect(
      cropText(
        { status: NAME_STATUSES.found, value: cropOf(LOG_RETIRED_CROP_ID) },
        TODAY
      )
    ).toBe('Judía · sembrado el 3 de abril');
  });

  it('keeps the sowing day of a crop whose plant left the catalog', () => {
    const crop = cropOf(
      LOG_RETIRED_CROP_ID,
      buildLogIndex({ kept: [buildCropHistoryEntry()], plants: new Map() })
    );

    expect(cropText({ status: NAME_STATUSES.found, value: crop }, TODAY)).toBe(
      'planta no disponible · sembrado el 3 de abril'
    );
  });

  it.each([
    [NAME_STATUSES.unavailable, 'cultivo no disponible'],
    [NAME_STATUSES.loading, 'Cargando…']
  ] as const)('reads an %s crop as «%s»', (status, expected) => {
    expect(cropText({ status }, TODAY)).toBe(expected);
  });
});

describe('bedNameText', () => {
  it.each([
    [
      {
        status: NAME_STATUSES.found,
        value: { name: 'Bancal norte', isDeleted: false }
      },
      'Bancal norte'
    ],
    [
      {
        status: NAME_STATUSES.found,
        value: {
          name: 'Bancal norte',
          locationName: 'Huerto de casa',
          isDeleted: true
        }
      },
      'Bancal norte · Huerto de casa'
    ],
    [
      {
        status: NAME_STATUSES.found,
        value: {
          name: 'Bancal norte',
          currentName: 'Bancal de tomates',
          isDeleted: false
        }
      },
      'Bancal norte (ahora «Bancal de tomates»)'
    ],
    [{ status: NAME_STATUSES.unavailable }, 'bancal no disponible'],
    [{ status: NAME_STATUSES.loading }, 'Cargando…']
  ] as const)('reads %o as «%s»', (state, expected) => {
    expect(bedNameText(state)).toBe(expected);
  });
});

describe('speciesText', () => {
  it.each([
    [{ status: NAME_STATUSES.found, value: 'Judía' }, 'Judía'],
    [{ status: NAME_STATUSES.unavailable }, 'planta no disponible'],
    [{ status: NAME_STATUSES.loading }, 'Cargando…']
  ] as const)('reads %o as «%s»', (state, expected) => {
    expect(speciesText(state)).toBe(expected);
  });
});

describe('logBedOptionLabel', () => {
  it('adds the location when the bed has one', () => {
    expect(
      logBedOptionLabel({ id: 'a', name: 'Norte', locationName: 'Casa' })
    ).toBe('Norte · Casa');
    expect(logBedOptionLabel({ id: 'a', name: 'Norte' })).toBe('Norte');
  });
});

describe('cropGroupText', () => {
  it('shows the sowing day of the only crop of a group', () => {
    const [group] = index.activeGroups;

    expect(cropGroupText(group, TODAY)).toBe(
      'Tomate · Cherry · sembrado el 3 de abril'
    );
    expect(cropGroupText(group, TODAY, 'Bancal norte')).toBe(
      'Tomate · Cherry · sembrado el 3 de abril · Bancal norte'
    );
  });

  it('counts the plants of a bigger group and numbers each one', () => {
    const [group] = buildLogIndex({
      beds: [
        buildLogBed({
          plantInstances: [
            buildLogCropInstance({ id: 'second', sownAt: '2026-05-10' }),
            buildLogCropInstance({ id: 'first' })
          ]
        })
      ]
    }).activeGroups;

    expect(cropGroupText(group, TODAY)).toBe('Tomate · Cherry · 2 plantas');
    expect(
      group.crops.map((crop, position) =>
        plantOptionText(crop, position + 1, TODAY)
      )
    ).toEqual([
      'Planta 1 · sembrada el 3 de abril',
      'Planta 2 · sembrada el 10 de mayo'
    ]);
  });
});

describe('cropSetSubjectText and logSubjectName', () => {
  it.each([
    [
      { status: NAME_STATUSES.found, value: 'Tomate' },
      14,
      'Tomate · 14 plantas'
    ],
    [{ status: NAME_STATUSES.found, value: 'Tomate' }, 1, 'Tomate · 1 planta'],
    [
      { status: NAME_STATUSES.unavailable },
      5,
      'planta no disponible · 5 plantas'
    ]
  ])(
    'formats crop set subject for %o with %i count',
    (species, count, expected) => {
      const actual = cropSetSubjectText(species, count);

      expect(actual).toBe(expected);
    }
  );

  it('falls back to «no disponible» for unknown scope in logSubjectName', () => {
    const actual = logSubjectName({
      scope: 'unknown',
      crop: undefined,
      species: undefined
    });

    expect(actual).toBe('no disponible');
  });

  it('formats crop set in logSubjectName', () => {
    const actual = logSubjectName({
      scope: 'crops',
      species: { status: NAME_STATUSES.found, value: 'Pimiento' },
      cropsCount: 8
    });

    expect(actual).toBe('Pimiento · 8 plantas');
  });
});

describe('texts of a handover', () => {
  const reader = { currentUsername: 'ana' };
  const potView = buildLogEntryView(buildHandoverEntry(), undefined, reader);
  const plantView = buildLogEntryView(
    buildCropHandoverEntry(),
    undefined,
    reader
  );

  it('gives the departure and the arrival different accessible names', () => {
    const arrival = buildLogEntryView(
      buildHandoverEntry({ details: { direction: 'arrival' } }),
      undefined,
      reader
    );

    expect(logEntryName(potView)).toBe('Entrega, Entregaste «Maceta grande»');
    expect(logEntryName(arrival)).toBe('Entrega, Trajiste «Maceta grande»');
  });

  it('adds the bed to the accessible name of a loose plant', () => {
    expect(logEntryName(plantView)).toBe(
      'Entrega, Entregaste «Tomate», Bancal norte'
    );
  });

  it.each([
    [
      'a bed',
      potView,
      'Borrar entrega de «Maceta grande» del 9 de diciembre',
      'Vas a borrar: entrega de «Maceta grande» del 9 de diciembre.'
    ],
    [
      'a loose plant',
      plantView,
      'Borrar entrega de Tomate del 9 de diciembre en Bancal norte',
      'Vas a borrar: entrega de Tomate del 9 de diciembre en Bancal norte.'
    ]
  ])(
    'says which handover of %s is deleted',
    (_label, view, button, summary) => {
      expect(logEntrySentence(view, TODAY, DELETE_BUTTON_KEYS)).toBe(button);
      expect(logEntrySentence(view, TODAY, DELETE_SUMMARY_KEYS)).toBe(summary);
    }
  );
});
