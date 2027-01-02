import { describe, expect, it } from 'vitest';

import {
  availableReminderActions,
  toReminderView
} from '../../../../src/pages/reminders/utils/reminderView';
import { buildLocation } from '../../../fixtures/locations/buildLocation';
import {
  buildCompletedReminder,
  buildCropReminder,
  buildDismissedReminder,
  buildReminder,
  REMINDER_BED_ID,
  REMINDER_CROP_ID,
  REMINDER_ID
} from '../../../fixtures/reminders/buildReminder';
import {
  buildSystemReminder,
  SYSTEM_ANOMALY_SLUG
} from '../../../fixtures/reminders/buildSystemReminder';
import {
  UNKNOWN_CAUSE_KIND_REMINDER,
  UNKNOWN_DEFERRAL_REASON_REMINDER,
  UNKNOWN_OUTLOOK_ENTRY_REMINDER,
  UNKNOWN_RESOLUTION_CODE_REMINDER,
  UNKNOWN_SCOPE_REMINDER,
  UNKNOWN_STATUS_REMINDER,
  UNKNOWN_TYPE_REMINDER
} from '../../../fixtures/reminders/unknownValueReminders';

describe('toReminderView', () => {
  it('keeps the plain fields and the source reminder', () => {
    const reminder = buildCropReminder({
      notes: 'Regar por la mañana',
      version: 4
    });

    const view = toReminderView(reminder);

    expect(view).toMatchObject({
      id: REMINDER_ID,
      bedId: REMINDER_BED_ID,
      plantInstanceIds: [REMINDER_CROP_ID],
      scheduledDate: '2026-12-10',
      notes: 'Regar por la mañana',
      version: 4,
      scope: 'crops',
      type: 'watering',
      status: 'pending',
      isSystemMade: false,
      isTypeLocked: false
    });
    expect(view.source).toBe(reminder);
  });

  it('gives a bed reminder an empty set of plants', () => {
    expect(toReminderView(buildReminder()).plantInstanceIds).toEqual([]);
  });

  it('keeps the closing date and the dismissal reason', () => {
    const view = toReminderView(buildDismissedReminder());

    expect(view.resolvedAt).toBe('2026-12-09T08:30:00.000Z');
    expect(view.dismissedReason).toBe('Ha llovido mucho');
  });

  it.each([
    ['scope', UNKNOWN_SCOPE_REMINDER],
    ['type', UNKNOWN_TYPE_REMINDER],
    ['status', UNKNOWN_STATUS_REMINDER]
  ] as const)('maps an unknown %s to unknown', (field, reminder) => {
    expect(toReminderView(reminder)[field]).toBe('unknown');
  });

  it('marks user reminders as not made by the app', () => {
    expect(toReminderView(buildReminder()).isSystemMade).toBe(false);
  });

  it('marks system reminders as made by the app', () => {
    expect(toReminderView(buildSystemReminder()).isSystemMade).toBe(true);
  });

  it.each([
    ['emergenceWindow', 'emergenceWindow'],
    ['weatherRisk', 'weatherRisk']
  ] as const)('keeps an anomaly risk raised by %s', (variant, outlookEntry) => {
    const view = toReminderView(buildSystemReminder(variant));

    expect(view.cause).toEqual({ kind: 'anomalyRisk', outlookEntry });
    expect(view.anomalySlug).toBe(SYSTEM_ANOMALY_SLUG);
  });

  it('maps a follow-up without resolving the previous reminder', () => {
    const view = toReminderView(buildSystemReminder('followUp'));

    expect(view.cause).toEqual({ kind: 'followUp' });
  });

  it('maps a cause with an unknown kind to unknown', () => {
    expect(toReminderView(UNKNOWN_CAUSE_KIND_REMINDER).cause).toEqual({
      kind: 'unknown'
    });
  });

  it('maps a shared reminder with its badge and location name', () => {
    const reminder = buildReminder({
      permission: 'editor',
      locationId: 'loc-shared'
    });
    const locations = new Map([
      [
        'loc-shared',
        buildLocation({
          id: 'loc-shared',
          name: 'Huerto de Lucía',
          ownerUsername: 'Lucía'
        })
      ]
    ]);

    const view = toReminderView(reminder, locations);

    expect(view.sharingBadge).toBe('Compartido por Lucía');
    expect(view.locationName).toBe('Huerto de Lucía');
  });

  it('maps an owned reminder without badge', () => {
    const reminder = buildReminder({
      permission: 'owner',
      locationId: 'loc-own'
    });

    const view = toReminderView(reminder);

    expect(view.sharingBadge).toBeUndefined();
  });

  it('treats a reminder without permission as own without badge', () => {
    const reminder = buildReminder({ permission: undefined });

    const view = toReminderView(reminder);

    expect(view.sharingBadge).toBeUndefined();
  });

  describe('deletion permissions', () => {
    const VIEWER = 'hortelano';

    it('allows delete on an owned reminder', () => {
      const reminder = buildReminder({
        permission: 'owner',
        metadata: {
          createdAt: new Date(),
          createdBy: VIEWER,
          updatedAt: new Date(),
          updatedBy: VIEWER
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.canDelete).toBe(true);
      expect(availableReminderActions(view)).toContain('delete');
    });

    it('allows delete on an editor reminder in my own garden', () => {
      const reminder = buildReminder({
        permission: 'owner',
        metadata: {
          createdAt: new Date(),
          createdBy: 'lucia',
          updatedAt: new Date(),
          updatedBy: 'lucia'
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.canDelete).toBe(true);
      expect(availableReminderActions(view)).toContain('delete');
    });

    it('allows delete on a shared reminder created by me', () => {
      const reminder = buildReminder({
        permission: 'editor',
        origin: 'user',
        metadata: {
          createdAt: new Date(),
          createdBy: VIEWER,
          updatedAt: new Date(),
          updatedBy: VIEWER
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.canDelete).toBe(true);
      expect(availableReminderActions(view)).toContain('delete');
    });

    it('forbids delete on a shared reminder created by someone else', () => {
      const reminder = buildReminder({
        permission: 'editor',
        origin: 'user',
        metadata: {
          createdAt: new Date(),
          createdBy: 'lucia',
          updatedAt: new Date(),
          updatedBy: 'lucia'
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.canDelete).toBe(false);
      expect(availableReminderActions(view)).not.toContain('delete');
    });

    it('forbids delete on a shared system reminder', () => {
      const reminder = buildReminder({
        permission: 'editor',
        origin: 'system',
        metadata: {
          createdAt: new Date(),
          createdBy: 'system',
          updatedAt: new Date(),
          updatedBy: 'system'
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.canDelete).toBe(false);
      expect(availableReminderActions(view)).not.toContain('delete');
    });
  });

  it('maps an anomaly risk with an unknown outlook entry', () => {
    expect(toReminderView(UNKNOWN_OUTLOOK_ENTRY_REMINDER).cause).toEqual({
      kind: 'anomalyRisk',
      outlookEntry: 'unknown'
    });
  });

  it('leaves the cause out when a system reminder has none', () => {
    const view = toReminderView(
      buildSystemReminder('weatherRisk', { overrides: { cause: undefined } })
    );

    expect(view.isSystemMade).toBe(true);
    expect(view.cause).toBeUndefined();
  });

  it('keeps a rain deferral', () => {
    const view = toReminderView(
      buildSystemReminder('weatherRisk', {
        deferral: { originalDate: '2026-12-08', reason: 'rain' }
      })
    );

    expect(view.deferral).toEqual({
      originalDate: '2026-12-08',
      reason: 'rain'
    });
  });

  it('maps an unknown deferral reason to unknown', () => {
    expect(toReminderView(UNKNOWN_DEFERRAL_REASON_REMINDER).deferral).toEqual({
      originalDate: '2026-12-08',
      reason: 'unknown'
    });
  });

  it('keeps a known resolution code', () => {
    expect(
      toReminderView(
        buildSystemReminder('weatherRisk', { resolutionCode: 'riskSubsided' })
      ).resolutionCode
    ).toBe('riskSubsided');
  });

  it('maps an unknown resolution code to unknown', () => {
    expect(
      toReminderView(UNKNOWN_RESOLUTION_CODE_REMINDER).resolutionCode
    ).toBe('unknown');
  });

  it('leaves the resolution code out when the app did not close it', () => {
    expect(
      toReminderView(buildCompletedReminder()).resolutionCode
    ).toBeUndefined();
  });

  it.each([
    ['a user reminder', buildReminder(), false],
    ['a system reminder', buildSystemReminder('followUp'), true],
    [
      'a user treatment linked to an anomaly',
      buildReminder({ type: 'treatment', anomalySlug: 'pulgon' }),
      true
    ]
  ])('locks the type of %s: %s', (_label, reminder, expected) => {
    expect(toReminderView(reminder).isTypeLocked).toBe(expected);
  });
});

describe('availableReminderActions', () => {
  it.each([
    [
      'pending',
      buildReminder(),
      ['complete', 'alreadyLogged', 'dismiss', 'edit', 'delete']
    ],
    [
      'pending transplant',
      buildReminder({ type: 'transplant' }),
      ['complete', 'dismiss', 'edit', 'delete']
    ],
    ['completed', buildCompletedReminder(), ['correct', 'reopen', 'delete']],
    [
      'completed by the app',
      buildCompletedReminder({ resolutionCode: 'anomalyRecovered' }),
      ['reopen', 'delete']
    ],
    ['dismissed', buildDismissedReminder(), ['reopen', 'delete']],
    ['unknown', UNKNOWN_STATUS_REMINDER, ['delete']]
  ])('offers the actions of a %s reminder', (_status, reminder, expected) => {
    expect(availableReminderActions(toReminderView(reminder))).toEqual(
      expected
    );
  });
});
