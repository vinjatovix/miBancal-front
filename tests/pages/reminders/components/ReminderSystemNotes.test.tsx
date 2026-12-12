import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/reminders';
import ReminderSystemNotes from '../../../../src/pages/reminders/components/ReminderCard/ReminderSystemNotes';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import type { AnomalySummary } from '../../../../src/types/Anomaly/Anomaly';
import type { Reminder } from '../../../../src/types/Reminder/Reminder';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import { buildReminder } from '../../../fixtures/reminders/buildReminder';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';

const TODAY = '2026-12-09';

function renderNotes(reminder: Reminder, anomaly?: AnomalySummary) {
  return render(
    <MemoryRouter>
      <ReminderSystemNotes
        view={toReminderView(reminder)}
        today={TODAY}
        anomaly={anomaly}
      />
    </MemoryRouter>
  );
}

describe('ReminderSystemNotes', () => {
  it('renders nothing when reminder has no system notes or anomaly', () => {
    const { container } = renderNotes(buildReminder());

    expect(container.firstChild).toBeNull();
  });

  it('renders cause sentence with anomaly link', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: { anomalySlug: 'mildiu' }
    });
    const anomaly = buildAnomalySummary({ slug: 'mildiu', name: 'Mildiu' });

    renderNotes(reminder, anomaly);

    expect(
      screen.getByText('Lo sugiere la app porque el tiempo favorece Mildiu.')
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Mildiu' })).toHaveAttribute(
      'href',
      '/anomalies/mildiu'
    );
  });

  it('renders deferral line with water drop icon', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      deferral: { originalDate: '2026-12-08', reason: 'rain' }
    });

    renderNotes(reminder);

    expect(
      screen.getByText('Movido por lluvia desde el 8 de diciembre.')
    ).toBeInTheDocument();
  });

  it('renders resolution text when present', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      resolutionCode: 'anomalyRecovered'
    });

    renderNotes(reminder);

    expect(
      screen.getByText('Lo cerró la app: el cultivo se ha recuperado.')
    ).toBeInTheDocument();
  });

  it('renders fallback text when anomaly is missing from catalog', () => {
    const reminder = buildSystemReminder('weatherRisk', {
      overrides: { anomalySlug: 'oruga-del-tomate' }
    });

    renderNotes(reminder);

    expect(
      screen.getByText('oruga-del-tomate (ya no está en el catálogo)')
    ).toBeInTheDocument();
  });
});
