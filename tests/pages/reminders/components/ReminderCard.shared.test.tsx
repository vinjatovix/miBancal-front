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
      creator: 'Lucía',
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
        onAction={() => {}}
      />
    );

    expect(screen.getByText('Compartido por Lucía')).toBeVisible();
    expect(screen.getByText('Creado por Lucía')).toBeVisible();
  });

  it('keeps the garden name when the shared bed cannot be read', () => {
    const view = buildTestView({
      sharingBadge: 'Compartido por Lucía',
      locationName: 'Huerto de Lucía'
    });

    render(<ReminderCard item={{ view, isOverdue: false }} today={TODAY} />);

    expect(
      screen.getByText('Bancal no disponible · Huerto de Lucía')
    ).toBeVisible();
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

  it('shows delete button on owned reminder and hides it on non-deletable shared reminders', () => {
    const ownView = buildTestView({ canDelete: true });
    const otherView = buildTestView({ canDelete: false });
    const systemView = buildTestView({ isSystemMade: true, canDelete: false });

    const { unmount } = render(
      <ReminderCard
        item={{ view: ownView, isOverdue: false }}
        today={TODAY}
        bed={BED}
        onAction={() => {}}
      />
    );
    expect(screen.getByRole('button', { name: /Borrar/ })).toBeInTheDocument();
    unmount();

    render(
      <ReminderCard
        item={{ view: otherView, isOverdue: false }}
        today={TODAY}
        bed={BED}
        onAction={() => {}}
      />
    );
    expect(
      screen.queryByRole('button', { name: /Borrar/ })
    ).not.toBeInTheDocument();
    unmount();

    render(
      <ReminderCard
        item={{ view: systemView, isOverdue: false }}
        today={TODAY}
        bed={BED}
        onAction={() => {}}
      />
    );
    expect(
      screen.queryByRole('button', { name: /Borrar/ })
    ).not.toBeInTheDocument();
  });

  it('does not add delete button after completing another user reminder', () => {
    const completedOtherView = buildTestView({
      status: 'completed',
      canDelete: false
    });

    render(
      <ReminderCard
        item={{ view: completedOtherView, isOverdue: false }}
        today={TODAY}
        bed={BED}
        onAction={() => {}}
      />
    );

    expect(
      screen.queryByRole('button', { name: /Borrar/ })
    ).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reabrir/ })).toBeInTheDocument();
  });
});
