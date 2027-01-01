import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/journal';
import { reminderAuthors } from '../../../../src/pages/reminders/utils/reminderAuthors';
import { DELETED_ACCOUNT_HOLDER } from '../../../../src/shared/utils/gardenSharing';
import {
  buildCompletedReminder,
  buildDismissedReminder,
  buildReminder
} from '../../../fixtures/reminders/buildReminder';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';

const VIEWER = 'hortelano';

describe('reminderAuthors', () => {
  it('identifies no creator when origin is system', () => {
    const reminder = buildSystemReminder();

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.creator).toBeUndefined();
  });

  it('identifies user creator when different from viewer', () => {
    const reminder = buildReminder({
      origin: 'user',
      metadata: {
        createdAt: new Date(),
        createdBy: 'Lucía',
        updatedAt: new Date(),
        updatedBy: 'Lucía'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.creator).toBe('Lucía');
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

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.creator).toBe('una cuenta borrada');
  });

  it('omits creator when it matches viewer', () => {
    const reminder = buildReminder({
      origin: 'user',
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER,
        updatedAt: new Date(),
        updatedBy: VIEWER
      }
    });

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.creator).toBeUndefined();
  });

  it('identifies no closer when reminder is pending', () => {
    const reminder = buildReminder({
      status: 'pending',
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER,
        updatedAt: new Date(),
        updatedBy: 'system'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.closer).toBeUndefined();
  });

  it('identifies no closer when closed with resolutionCode', () => {
    const reminder = buildCompletedReminder({
      resolutionCode: 'actionLogged',
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER,
        updatedAt: new Date(),
        updatedBy: 'Carlos'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.closer).toBeUndefined();
  });

  it('identifies closer on completed reminder without resolutionCode', () => {
    const reminder = buildCompletedReminder({
      resolutionCode: undefined,
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER,
        updatedAt: new Date(),
        updatedBy: 'Carlos'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.closer).toBe('Carlos');
  });

  it('identifies closer on dismissed reminder without resolutionCode', () => {
    const reminder = buildDismissedReminder({
      resolutionCode: undefined,
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER,
        updatedAt: new Date(),
        updatedBy: 'Carlos'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors.closer).toBe('Carlos');
  });

  it('identifies the creator and the closer of the same reminder', () => {
    const reminder = buildCompletedReminder({
      origin: 'user',
      resolutionCode: undefined,
      metadata: {
        createdAt: new Date(),
        createdBy: 'Lucía',
        updatedAt: new Date(),
        updatedBy: 'Carlos'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER);

    expect(authors).toEqual({ creator: 'Lucía', closer: 'Carlos' });
  });
});
