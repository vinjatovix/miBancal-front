import { describe, expect, it } from 'vitest';

import { legacyJournalSearch } from '../../../../src/pages/journal/utils/legacyJournalSearch';

const BED_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const CROP_ID = '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d';

function translate(from: 'reminders' | 'cultivationLog', query: string) {
  return legacyJournalSearch(from, new URLSearchParams(query)).toString();
}

describe('legacyJournalSearch', () => {
  it('opens the agenda tab from the reminders', () => {
    expect(translate('reminders', '')).toBe('tab=agenda');
  });

  it('translates every reminders key', () => {
    expect(
      translate(
        'reminders',
        `status=all&type=watering&bed=${BED_ID}&from=2026-12-01&to=2026-12-31`
      )
    ).toBe(
      `tab=agenda&bed=${BED_ID}&agendaStatus=all&agendaType=watering&agendaFrom=2026-12-01&agendaTo=2026-12-31`
    );
  });

  it('opens the default tab from the cultivation log', () => {
    expect(translate('cultivationLog', '')).toBe('');
  });

  it('translates every cultivation log key', () => {
    expect(
      translate('cultivationLog', `type=harvest&bed=${BED_ID}&crop=${CROP_ID}`)
    ).toBe(`bed=${BED_ID}&logType=harvest&logCrop=${CROP_ID}`);
  });

  it('copies the values as they are', () => {
    expect(translate('reminders', 'status=archived&bed=no-es-uuid')).toBe(
      'tab=agenda&bed=no-es-uuid&agendaStatus=archived'
    );
  });

  it('leaves out the keys it does not know', () => {
    expect(translate('reminders', 'crop=x&page=2')).toBe('tab=agenda');
    expect(translate('cultivationLog', 'status=all&from=2026-12-01')).toBe('');
  });
});
