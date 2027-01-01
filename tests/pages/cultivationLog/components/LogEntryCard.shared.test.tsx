import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import '../../../../src/i18n/messages/journal';
import LogEntryCard from '../../../../src/pages/cultivationLog/components/LogEntryCard/LogEntryCard';
import { NAME_STATUSES } from '../../../../src/pages/cultivationLog/utils/logGarden';
import type { LogEntryView } from '../../../../src/pages/cultivationLog/utils/logEntryView';
import { transplantRows } from '../../../../src/pages/cultivationLog/utils/transplantRows';
import { LOCATION_PERMISSIONS } from '../../../../src/types/Location/Location';
import { buildLogNames } from '../../../fixtures/cultivationLog/buildLogNames';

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

describe('LogEntryCard (shared and unavailable crops)', () => {
  it('renders an owned entry without sharing badge', () => {
    const view = buildView({ sharingBadge: undefined, canDelete: true });

    render(<LogEntryCard view={view} today={TODAY} onDelete={() => {}} />);

    expect(screen.queryByText(/^Compartido/)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Borrar/ })).toBeInTheDocument();
  });

  it('renders a shared entry with its badge and hides delete when canDelete is false', () => {
    const view = buildView({
      sharingBadge: 'Compartido por Lucía',
      recordedBy: 'Lucía',
      canDelete: false
    });

    render(<LogEntryCard view={view} today={TODAY} onDelete={() => {}} />);

    expect(screen.getByText('Compartido por Lucía')).toBeVisible();
    expect(screen.getByText('Anotada por Lucía')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: /Borrar/ })
    ).not.toBeInTheDocument();
  });

  it('renders a shared entry with unavailable crop visibly', () => {
    const view = buildView({
      sharingBadge: 'Compartido',
      crop: { status: NAME_STATUSES.unavailable }
    });

    render(<LogEntryCard view={view} today={TODAY} />);

    expect(screen.getByText('Compartido')).toBeVisible();
    expect(screen.getByText('cultivo no disponible')).toBeVisible();
  });

  it('renders both sides of a transplant with a hidden destination', () => {
    const view = buildView({
      type: 'transplant',
      scope: 'instance',
      sharingBadge: 'Compartido',
      details: transplantRows(
        {
          details: { fromBedId: 'bed-1' },
          bedName: 'Bancal Salida',
          locationName: 'Huerto Ajeno',
          permission: LOCATION_PERMISSIONS.editor
        },
        buildLogNames({ bedsById: new Map() })
      )
    });

    render(<LogEntryCard view={view} today={TODAY} />);

    expect(screen.getByText('Bancal Salida · Huerto Ajeno')).toBeVisible();
    expect(screen.getByText('Un huerto no compartido contigo')).toBeVisible();
  });

  it('hides delete button on an outgoing transplant with canDelete false', () => {
    const view = buildView({
      type: 'transplant',
      scope: 'instance',
      sharingBadge: 'Compartido',
      canDelete: false,
      details: [
        {
          labelKey: 'cultivationLog.entry.labels.fromBed',
          value: 'Bancal Salida · Huerto Ajeno'
        }
      ]
    });

    render(<LogEntryCard view={view} today={TODAY} onDelete={() => {}} />);

    expect(
      screen.queryByRole('button', { name: /Borrar/ })
    ).not.toBeInTheDocument();
  });
});
