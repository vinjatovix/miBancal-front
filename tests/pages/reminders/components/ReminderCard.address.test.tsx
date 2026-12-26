import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import ReminderCard from '../../../../src/pages/reminders/components/ReminderCard/ReminderCard';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';

describe('ReminderCard address', () => {
  it('links to the anomaly by its slug', () => {
    const anomaly = buildAnomalySummary({
      slug: 'araña roja',
      name: 'Araña roja'
    });
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: { anomalySlug: anomaly.slug }
    });

    render(
      <MemoryRouter>
        <ReminderCard
          item={{ view: toReminderView(reminder), isOverdue: false }}
          today="2026-12-09"
          anomaly={anomaly}
        />
      </MemoryRouter>
    );

    expect(screen.getByRole('link', { name: 'Araña roja' })).toHaveAttribute(
      'href',
      '/anomalies/ara%C3%B1a%20roja'
    );
  });
});
