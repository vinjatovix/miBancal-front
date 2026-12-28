import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/journal';
import '../../../../src/i18n/messages/reminders';
import ReminderCard from '../../../../src/pages/reminders/components/ReminderCard/ReminderCard';
import type { ReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import { buildReminder } from '../../../fixtures/reminders/buildReminder';

const TODAY = '2026-12-09';
const BED = { id: 'b-1', name: 'Bancal A' };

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
    status: 'pending',
    isSystemMade: false,
    isTypeLocked: false,
    source: reminder,
    ...overrides
  };
}

describe('ReminderCard (shared garden integration)', () => {
  it('renders an owned reminder without badge', () => {
    const view = buildTestView({ sharingBadge: undefined });

    render(
      <ReminderCard
        item={{ view, isOverdue: false }}
        today={TODAY}
        bed={BED}
        onAction={() => {}}
      />
    );

    expect(screen.queryByText(/^Compartido/)).not.toBeInTheDocument();
  });

  it('renders a shared reminder with sharing badge and author line', () => {
    const view = buildTestView({
      sharingBadge: 'Compartido por Lucía',
      source: buildReminder({
        origin: 'user',
        metadata: {
          createdAt: new Date(),
          createdBy: 'Lucía',
          updatedAt: new Date(),
          updatedBy: 'Lucía'
        }
      })
    });

    render(
      <ReminderCard
        item={{ view, isOverdue: false }}
        today={TODAY}
        bed={BED}
        currentUserId="viewer"
        onAction={() => {}}
      />
    );

    expect(screen.getByText('Compartido por Lucía')).toBeVisible();
    expect(screen.getByText('Creado por Lucía')).toBeVisible();
  });

  it('renders unavailable crop message when plant is not found', () => {
    const view = buildTestView({
      scope: 'crops',
      plantInstanceIds: ['missing-crop-id']
    });

    render(
      <ReminderCard
        item={{ view, isOverdue: false }}
        today={TODAY}
        bed={BED}
        crops={[]}
        onAction={() => {}}
      />
    );

    expect(screen.getByText('Cultivo no disponible')).toBeVisible();
  });
});
