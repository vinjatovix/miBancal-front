import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import '../../../../src/i18n/messages/journal';
import LogEntryCard from '../../../../src/pages/cultivationLog/components/LogEntryCard/LogEntryCard';
import { NAME_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';

const TODAY = '2026-12-09';

function buildView(overrides: Partial<LogEntryView> = {}): LogEntryView {
  return {
    id: 'entry-1',
    date: '2026-12-09',
    type: 'watering',
    scope: 'bed',
    bed: {
      status: NAME_STATUSES.found,
      value: { name: 'Bancal A', isDeleted: false }
    },
    details: [],
    canDelete: true,
    ...overrides
  };
}

describe('LogEntryCard (author line)', () => {
  it('renders author line when recordedBy is present', () => {
    const view = buildView({ recordedBy: 'Lucía' });

    render(<LogEntryCard view={view} today={TODAY} />);

    expect(screen.getByText('Anotada por Lucía')).toBeVisible();
  });

  it('omits author line when recordedBy is absent', () => {
    const view = buildView({ recordedBy: undefined });

    render(<LogEntryCard view={view} today={TODAY} />);

    expect(screen.queryByText(/^Anotada por/)).not.toBeInTheDocument();
  });

  it('renders una cuenta borrada when author is deleted account', () => {
    const view = buildView({ recordedBy: 'una cuenta borrada' });

    render(<LogEntryCard view={view} today={TODAY} />);

    expect(screen.getByText('Anotada por una cuenta borrada')).toBeVisible();
  });

  it('renders author line on an editor entry in an owned garden', () => {
    const view = buildView({
      sharingBadge: undefined,
      recordedBy: 'Lucía'
    });

    render(<LogEntryCard view={view} today={TODAY} />);

    expect(screen.queryByText(/^Compartido/)).not.toBeInTheDocument();
    expect(screen.getByText('Anotada por Lucía')).toBeVisible();
  });
});
