import { describe, expect, it } from 'vitest';

import { journalMessages } from '../../src/i18n/messages/journal';

const COMPLETION_WORDING = /\b(completa|completar|hecho)\b/i;
const REMINDER_WORDING = /\brecordatorios?\b/i;

function collectLeaves(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (typeof node !== 'object' || node === null) return [];
  return Object.values(node).flatMap(collectLeaves);
}

function suggestsCompletingReminders(text: string): boolean {
  return COMPLETION_WORDING.test(text) && REMINDER_WORDING.test(text);
}

describe('journal vocabulary', () => {
  it('collects the texts of the page', () => {
    expect(collectLeaves(journalMessages)).toContain(
      journalMessages.journal.page.title
    );
  });

  it.each([
    'Anotar la labor completa el recordatorio.',
    'Al completar la labor, el recordatorio desaparece.',
    'Recordatorio hecho'
  ])('flags «%s»', (text) => {
    expect(suggestsCompletingReminders(text)).toBe(true);
  });

  it('never suggests that recording work completes a reminder', () => {
    const offending = collectLeaves(journalMessages).filter(
      suggestsCompletingReminders
    );

    expect(offending).toEqual([]);
  });
});
