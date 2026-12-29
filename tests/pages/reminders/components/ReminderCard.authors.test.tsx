import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/journal';
import '../../../../src/i18n/messages/reminders';
import ReminderCard from '../../../../src/pages/reminders/components/ReminderCard/ReminderCard';
import type { ReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import { buildReminder } from '../../../fixtures/reminders/buildReminder';

const TODAY = '2026-12-09';
const BED = { id: 'bed-1', name: 'Bancal A' };

function buildTestView(overrides: Partial<ReminderView> = {}): ReminderView {
  const reminder = buildReminder();
  return {
    id: reminder.id,
    bedId: reminder.bedId,
    plantInstanceIds: [],
    scheduledDate: reminder.scheduledDate,
    version: reminder.version,
    scope: 'bed',
    type: 'watering',
    status: 'completed',
    resolvedAt: '2026-12-09T10:00:00.000Z',
    isSystemMade: false,
    isTypeLocked: false,
    source: reminder,
    ...overrides
  };
}

describe('ReminderCard (authors: creator and closer)', () => {
  it('renders both creator and completed closer names', () => {
    const view = buildTestView({
      creator: 'Lucía',
      closer: 'Carlos',
      status: 'completed'
    });

    render(
      <ReminderCard item={{ view, isOverdue: false }} today={TODAY} bed={BED} />
    );

    expect(screen.getByText('Creado por Lucía')).toBeVisible();
    expect(screen.getByText('Completado por Carlos')).toBeVisible();
  });

  it('renders dismissed closer name', () => {
    const view = buildTestView({
      closer: 'Carlos',
      status: 'dismissed'
    });

    render(
      <ReminderCard item={{ view, isOverdue: false }} today={TODAY} bed={BED} />
    );

    expect(screen.getByText('Descartado por Carlos')).toBeVisible();
  });

  it('names once the person who created and closed it', () => {
    const view = buildTestView({
      creator: 'Lucía',
      closer: 'Lucía',
      status: 'completed'
    });

    render(
      <ReminderCard item={{ view, isOverdue: false }} today={TODAY} bed={BED} />
    );

    expect(screen.getByText('Completado por Lucía')).toBeVisible();
    expect(screen.queryByText('Creado por Lucía')).not.toBeInTheDocument();
  });

  it('never displays raw system or deleted-account-holder text', () => {
    const view = buildTestView({
      creator: 'una cuenta borrada',
      closer: 'una cuenta borrada',
      status: 'completed'
    });

    const { container } = render(
      <ReminderCard item={{ view, isOverdue: false }} today={TODAY} bed={BED} />
    );

    expect(screen.getByText('Completado por una cuenta borrada')).toBeVisible();
    expect(container.textContent).not.toContain('deleted-account-holder');
    expect(container.textContent).not.toContain('system');
  });
});
