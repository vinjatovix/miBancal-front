import { describe, expect, it } from 'vitest';

import '../../../../src/i18n/messages/journal';
import '../../../../src/i18n/messages/reminders';
import { reminderAuthors } from '../../../../src/pages/reminders/utils/reminderAuthors';
import { authorLine } from '../../../../src/pages/reminders/utils/reminderTexts';
import { DELETED_ACCOUNT_HOLDER } from '../../../../src/shared/utils/gardenSharing';
import {
  buildCompletedReminder,
  buildDismissedReminder,
  buildReminder
} from '../../../fixtures/reminders/buildReminder';
import { buildSystemReminder } from '../../../fixtures/reminders/buildSystemReminder';

const VIEWER_ID = 'user-viewer';

describe('reminderAuthors', () => {
  it('identifies no creator when origin is system', () => {
    const reminder = buildSystemReminder();

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.creator).toBeUndefined();
    expect(authorLine(authors)).toBeUndefined();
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

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.creator).toBe('Lucía');
    expect(authorLine(authors)).toBe('Creado por Lucía');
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

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.creator).toBe('una cuenta borrada');
    expect(authorLine(authors)).toBe('Creado por una cuenta borrada');
  });

  it('omits creator when it matches viewer', () => {
    const reminder = buildReminder({
      origin: 'user',
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER_ID,
        updatedAt: new Date(),
        updatedBy: VIEWER_ID
      }
    });

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.creator).toBeUndefined();
  });

  it('identifies no closer when reminder is pending', () => {
    const reminder = buildReminder({
      status: 'pending',
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER_ID,
        updatedAt: new Date(),
        updatedBy: 'system'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.closer).toBeUndefined();
  });

  it('identifies no closer when closed with resolutionCode', () => {
    const reminder = buildCompletedReminder({
      resolutionCode: 'actionLogged',
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER_ID,
        updatedAt: new Date(),
        updatedBy: 'Carlos'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.closer).toBeUndefined();
  });

  it('identifies closer on completed reminder without resolutionCode', () => {
    const reminder = buildCompletedReminder({
      resolutionCode: undefined,
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER_ID,
        updatedAt: new Date(),
        updatedBy: 'Carlos'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.closer).toBe('Carlos');
    expect(authors.closerVerb).toBe('completed');
    expect(authorLine(authors)).toBe('Completado por Carlos');
  });

  it('identifies closer on dismissed reminder without resolutionCode', () => {
    const reminder = buildDismissedReminder({
      resolutionCode: undefined,
      metadata: {
        createdAt: new Date(),
        createdBy: VIEWER_ID,
        updatedAt: new Date(),
        updatedBy: 'Carlos'
      }
    });

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authors.closer).toBe('Carlos');
    expect(authors.closerVerb).toBe('dismissed');
    expect(authorLine(authors)).toBe('Descartado por Carlos');
  });

  it('combines creator and closer into authorLine', () => {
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

    const authors = reminderAuthors(reminder, VIEWER_ID);

    expect(authorLine(authors)).toBe(
      'Creado por Lucía · Completado por Carlos'
    );
  });
});
