import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { handoverOf } from '../../../../src/pages/cultivationLog/utils/logHandover';
import {
  DELETED_ACCOUNT_HOLDER,
  SYSTEM_ACCOUNT_HOLDER
} from '../../../../src/shared/utils/gardenSharing';
import {
  buildCropHandoverEntry,
  buildHandoverEntry,
  buildWateringEntry
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogNames } from '../../../fixtures/cultivationLog/buildLogNames';
import { UNKNOWN_DIRECTION_ENTRY } from '../../../fixtures/cultivationLog/unknownValueEntries';

const ARRIVAL = { direction: 'arrival' } as const;

function sentenceOf(
  entry: Parameters<typeof handoverOf>[0],
  reader?: string,
  names = buildLogNames()
): string | undefined {
  return handoverOf(entry, names, reader)?.sentence;
}

describe('handoverOf', () => {
  it.each([
    ['ana', 'departure', 'Entregaste «Maceta grande»'],
    ['luis', 'departure', 'ana entregó «Maceta grande»'],
    ['ana', 'arrival', 'Trajiste «Maceta grande»'],
    ['luis', 'arrival', 'ana trajo «Maceta grande»']
  ] as const)('tells %s about a %s: %s', (reader, direction, expected) => {
    const entry = buildHandoverEntry({ details: { direction } });

    expect(sentenceOf(entry, reader)).toBe(expected);
  });

  it('names the author when nobody is signed in', () => {
    expect(sentenceOf(buildHandoverEntry())).toBe(
      'ana entregó «Maceta grande»'
    );
  });

  it('starts with a capital letter for an erased account', () => {
    const entry = buildHandoverEntry({
      details: ARRIVAL,
      recordedBy: DELETED_ACCOUNT_HOLDER
    });

    expect(sentenceOf(entry, 'luis')).toBe(
      'Una cuenta borrada trajo «Maceta grande»'
    );
  });

  it.each([
    ['the system', SYSTEM_ACCOUNT_HOLDER],
    ['nobody', undefined]
  ])('says «Alguien» when %s is the author', (_label, recordedBy) => {
    const entry = { ...buildHandoverEntry(), recordedBy };

    expect(sentenceOf(entry as typeof entry & { recordedBy: string })).toBe(
      'Alguien entregó «Maceta grande»'
    );
  });

  it('names a loose plant by its recorded species', () => {
    expect(sentenceOf(buildCropHandoverEntry(), 'ana')).toBe(
      'Entregaste «Tomate»'
    );
  });

  it.each([
    [false, 'Entregaste «planta no disponible»'],
    [true, 'Entregaste «Cargando…»']
  ])(
    'copes with a species without a name while loading is %s',
    (arePlantsLoading, expected) => {
      const names = buildLogNames({ plantsById: new Map(), arePlantsLoading });

      expect(sentenceOf(buildCropHandoverEntry(), 'ana', names)).toBe(expected);
    }
  );

  it('says that a plant is not available when the entry did not record it', () => {
    const entry = buildCropHandoverEntry({ cropsSnapshot: [] });

    expect(sentenceOf(entry, 'ana')).toBe('Entregaste «planta no disponible»');
  });

  it('keeps the name and gives no sentence for an unknown direction', () => {
    expect(handoverOf(UNKNOWN_DIRECTION_ENTRY, buildLogNames(), 'ana')).toEqual(
      { isWholeBed: true, itemName: 'Maceta grande', sentence: undefined }
    );
  });

  it('ignores the other kinds of work', () => {
    expect(handoverOf(buildWateringEntry(), buildLogNames())).toBeUndefined();
  });
});
