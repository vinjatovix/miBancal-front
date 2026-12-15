import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import AgendaDayGroup from '../../../../src/pages/reminders/components/AgendaDayGroup/AgendaDayGroup';
import type {
  AgendaGroup,
  AgendaItem
} from '../../../../src/pages/reminders/utils/agendaGroups';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import {
  buildReminder,
  reminderId
} from '../../../fixtures/reminders/buildReminder';

const TODAY = '2026-12-09';

function items(count: number): AgendaItem[] {
  return Array.from({ length: count }, (_, index) => ({
    view: toReminderView(buildReminder({ id: reminderId(index + 1) })),
    isOverdue: false
  }));
}

function renderGroup(group: AgendaGroup) {
  return render(
    <AgendaDayGroup
      group={group}
      today={TODAY}
      renderItem={(item) => <span>{item.view.id}</span>}
    />
  );
}

describe('AgendaDayGroup', () => {
  it.each<[AgendaGroup, string]>([
    [{ kind: 'overdue', key: 'overdue', items: items(1) }, 'Vencidos'],
    [
      { kind: 'today', key: `day-${TODAY}`, date: TODAY, items: items(1) },
      'Hoy'
    ],
    [
      {
        kind: 'day',
        key: 'day-2026-12-10',
        date: '2026-12-10',
        isTomorrow: true,
        items: items(1)
      },
      'Mañana'
    ],
    [
      {
        kind: 'day',
        key: 'day-2026-12-12',
        date: '2026-12-12',
        isTomorrow: false,
        items: items(1)
      },
      'sábado, 12 de diciembre'
    ]
  ])('titles the group with a level 2 heading', (group, title) => {
    renderGroup(group);

    const heading = screen.getByRole('heading', { level: 2 });
    expect(heading).toHaveTextContent(title);
    expect(screen.getByRole('region', { name: title })).toBeInTheDocument();
  });

  it('lists one item per reminder', () => {
    renderGroup({ kind: 'overdue', key: 'overdue', items: items(3) });

    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(within(list).getByText(reminderId(2))).toBeInTheDocument();
  });
});
