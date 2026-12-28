import { describe, expect, it } from 'vitest';

import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import type {
  ReminderResolutionCode,
  ReminderStatus
} from '../../../../src/types/Reminder/Reminder';
import { DELETED_ACCOUNT_HOLDER } from '../../../../src/shared/utils/gardenSharing';
import {
  buildCompletedReminder,
  buildDismissedReminder,
  buildReminder
} from '../../../fixtures/reminders/buildReminder';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';

const VIEWER = 'hortelano';

describe('toReminderView (authors)', () => {
  describe('creator', () => {
    it('shows creator when created by another user', () => {
      const reminder = buildReminder({
        origin: 'user',
        metadata: {
          createdAt: new Date(),
          createdBy: 'Lucía',
          updatedAt: new Date(),
          updatedBy: 'Lucía'
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.creator).toBe('Lucía');
    });

    it('omits creator when created by the viewer', () => {
      const reminder = buildReminder({
        origin: 'user',
        metadata: {
          createdAt: new Date(),
          createdBy: VIEWER,
          updatedAt: new Date(),
          updatedBy: VIEWER
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.creator).toBeUndefined();
    });

    it('translates deleted-account-holder for creator', () => {
      const reminder = buildReminder({
        origin: 'user',
        metadata: {
          createdAt: new Date(),
          createdBy: DELETED_ACCOUNT_HOLDER,
          updatedAt: new Date(),
          updatedBy: DELETED_ACCOUNT_HOLDER
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.creator).toBe('una cuenta borrada');
    });

    it('omits creator when created by the app (system)', () => {
      const reminder = buildSystemReminder();

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.creator).toBeUndefined();
    });
  });

  describe('closer', () => {
    it('shows closer when closed by another user without resolutionCode', () => {
      const reminder = buildCompletedReminder({
        resolutionCode: undefined,
        metadata: {
          createdAt: new Date(),
          createdBy: VIEWER,
          updatedAt: new Date(),
          updatedBy: 'Carlos'
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.closer).toBe('Carlos');
    });

    it('omits closer when closed by the viewer', () => {
      const reminder = buildCompletedReminder({
        resolutionCode: undefined,
        metadata: {
          createdAt: new Date(),
          createdBy: 'Lucía',
          updatedAt: new Date(),
          updatedBy: VIEWER
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.closer).toBeUndefined();
    });

    it('translates deleted-account-holder for closer', () => {
      const reminder = buildDismissedReminder({
        resolutionCode: undefined,
        metadata: {
          createdAt: new Date(),
          createdBy: VIEWER,
          updatedAt: new Date(),
          updatedBy: DELETED_ACCOUNT_HOLDER
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.closer).toBe('una cuenta borrada');
    });

    it.each(['actionLogged', 'unknownCode'] as const)(
      'omits closer when closed with resolutionCode %s even if updatedBy is a person',
      (resolutionCode) => {
        const reminder = buildCompletedReminder({
          resolutionCode: resolutionCode as unknown as ReminderResolutionCode,
          metadata: {
            createdAt: new Date(),
            createdBy: VIEWER,
            updatedAt: new Date(),
            updatedBy: 'Carlos'
          }
        });

        const view = toReminderView(reminder, undefined, VIEWER);

        expect(view.closer).toBeUndefined();
      }
    );

    it('omits closer when reminder is pending even if updatedBy is system', () => {
      const reminder = buildReminder({
        status: 'pending',
        metadata: {
          createdAt: new Date(),
          createdBy: VIEWER,
          updatedAt: new Date(),
          updatedBy: 'system'
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.closer).toBeUndefined();
    });

    it('omits closer when reminder has an unknown status', () => {
      const reminder = buildReminder({
        status: 'unknownStatus' as unknown as ReminderStatus,
        metadata: {
          createdAt: new Date(),
          createdBy: VIEWER,
          updatedAt: new Date(),
          updatedBy: 'Carlos'
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.closer).toBeUndefined();
    });

    it('shows only closer on an app reminder closed by a person', () => {
      const reminder = buildSystemReminder('weatherRisk', {
        overrides: {
          status: 'completed',
          resolutionCode: undefined,
          metadata: {
            createdAt: new Date(),
            createdBy: 'system',
            updatedAt: new Date(),
            updatedBy: 'Carlos'
          }
        }
      });

      const view = toReminderView(reminder, undefined, VIEWER);

      expect(view.creator).toBeUndefined();
      expect(view.closer).toBe('Carlos');
    });
  });
});
