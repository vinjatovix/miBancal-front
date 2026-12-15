import { describe, expect, it } from 'vitest';

import { remindersMessages } from '../../src/i18n/messages/reminders';
import { findForbiddenOutlookWording } from '../test-utils/outlookVocabulary';

const IMPERATIVE_DUTY = /\bdebes\b/i;

function collectLeaves(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (typeof node !== 'object' || node === null) return [];
  return Object.values(node).flatMap(collectLeaves);
}

describe('reminders vocabulary', () => {
  it('collects every reminder text', () => {
    const texts = collectLeaves(remindersMessages);

    expect(texts).toContain(remindersMessages.reminder.page.title);
  });

  it('never uses infection, diagnosis or no-risk wording', () => {
    const offending = collectLeaves(remindersMessages).filter(
      (text) => findForbiddenOutlookWording(text).length > 0
    );

    expect(offending).toEqual([]);
  });

  it('suggests instead of telling the user what they must do', () => {
    const offending = collectLeaves(remindersMessages).filter((text) =>
      IMPERATIVE_DUTY.test(text)
    );

    expect(offending).toEqual([]);
  });
});
