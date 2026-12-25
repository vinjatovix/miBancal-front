import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import { toLogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { NAME_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import {
  buildTransplantEntry,
  buildWateringEntry,
  LOG_OTHER_BED_ID
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import {
  buildLogBed,
  buildLogIndex,
  buildOtherLogBed
} from '../../../fixtures/cultivationLog/buildLogGarden';
import { buildLogNames } from '../../../fixtures/cultivationLog/buildLogNames';
import { RECORDED_BED } from '../../../fixtures/cultivationLog/recordedNames';

function namesOfBeds(name: string, otherName = 'Bancal sur') {
  const { bedsById } = buildLogIndex({
    beds: [buildLogBed({ name }), buildOtherLogBed({ name: otherName })]
  });
  return buildLogNames({ bedsById });
}

describe('an entry of a renamed bed', () => {
  it.each([
    ['another name', 'Bancal norte', 'Bancal de tomates'],
    ['another case', 'Bancal norte', 'Bancal Norte'],
    ['another accent', 'Bancal jardin', 'Bancal jardín']
  ])('keeps both names after %s', (_label, bedName, currentName) => {
    const entry = buildWateringEntry({ ...RECORDED_BED, bedName });

    expect(toLogEntryView(entry, namesOfBeds(currentName)).bed).toEqual({
      status: NAME_STATUSES.found,
      value: { name: bedName, currentName, isDeleted: false }
    });
  });

  it.each([
    ['the same name', 'Bancal norte', 'Bancal norte'],
    ['outer spaces in the recorded name', ' Bancal norte ', 'Bancal norte'],
    ['outer spaces in the current name', 'Bancal norte', 'Bancal norte ']
  ])('gives one name with %s', (_label, bedName, currentName) => {
    const entry = buildWateringEntry({ ...RECORDED_BED, bedName });

    expect(toLogEntryView(entry, namesOfBeds(currentName)).bed).toEqual({
      status: NAME_STATUSES.found,
      value: { name: 'Bancal norte', isDeleted: false }
    });
  });

  it.each([
    [
      'origin',
      namesOfBeds('Semillero viejo'),
      ['Semillero (ahora «Semillero viejo»)', 'Bancal sur']
    ],
    [
      'destination',
      namesOfBeds('Semillero', 'Bancal de tomates'),
      ['Semillero', 'Bancal sur (ahora «Bancal de tomates»)']
    ]
  ])('names the renamed %s of a transplant', (_label, names, values) => {
    const entry = buildTransplantEntry({
      bedId: LOG_OTHER_BED_ID,
      bedName: 'Bancal sur',
      locationName: 'Huerto de casa',
      originBedName: 'Semillero'
    });

    expect(
      toLogEntryView(entry, names).details.map((row) => row.value)
    ).toEqual(values);
  });
});
