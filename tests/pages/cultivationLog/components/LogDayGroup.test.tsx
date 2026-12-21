import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import LogDayGroup from '../../../../src/pages/cultivationLog/components/LogDayGroup/LogDayGroup';
import {
  buildHarvestEntry,
  buildWateringEntry,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogEntryView } from '../../../fixtures/cultivationLog/buildLogEntryView';

const TODAY = '2026-12-09';
const initialTimeZone = process.env.TZ;

afterEach(() => {
  if (initialTimeZone === undefined) delete process.env.TZ;
  else process.env.TZ = initialTimeZone;
});

function renderDay(date: string) {
  const entries = [
    buildLogEntryView(buildWateringEntry({ id: logEntryId(1), date })),
    buildLogEntryView(buildHarvestEntry({ id: logEntryId(2), date }))
  ];
  render(
    <LogDayGroup
      group={{ date, entries }}
      today={TODAY}
      renderEntry={(view) => <span>{view.type}</span>}
    />
  );
}

describe('LogDayGroup', () => {
  it.each([
    ['2026-12-09', 'Hoy'],
    ['2026-12-08', 'Ayer'],
    ['2026-07-10', 'viernes, 10 de julio'],
    ['2025-07-10', 'jueves, 10 de julio de 2025']
  ])('titles %s as «%s»', (date, title) => {
    renderDay(date);

    expect(
      screen.getByRole('heading', { level: 2, name: new RegExp(title, 'i') })
    ).toBeInTheDocument();
  });

  it('lists the entries of the day under its name', () => {
    renderDay('2026-12-08');

    const list = screen.getByRole('list', { name: 'Ayer' });
    expect(
      within(list)
        .getAllByRole('listitem')
        .map((item) => item.textContent)
    ).toEqual(['watering', 'harvest']);
  });

  it.each(['Pacific/Kiritimati', 'Pacific/Pago_Pago'])(
    'shows the recorded day in %s',
    (timeZone) => {
      process.env.TZ = timeZone;

      renderDay('2026-07-10');

      expect(
        screen.getByRole('heading', { name: /10 de julio/i })
      ).toBeInTheDocument();
    }
  );
});
