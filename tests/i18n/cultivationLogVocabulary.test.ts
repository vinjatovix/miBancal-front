import { describe, expect, it } from 'vitest';

import { cultivationLogMessages } from '../../src/i18n/messages/cultivationLog';

const FORBIDDEN_WORDING =
  /\b(recordatorios?|agenda|editar|cosecha final|termina|terminado)\b/i;

const OTHER_FORBIDDEN_WORDING = /\b(editar|cosecha final|termina|terminado)\b/i;

const { deletion, toast } = cultivationLogMessages.cultivationLog;
const REOPENING_TEXTS: ReadonlySet<string> = new Set([
  toast.deletedAndReopened,
  deletion.reopenOne,
  deletion.reopenMany,
  deletion.checkFailed
]);

function collectLeaves(node: unknown): string[] {
  if (typeof node === 'string') return [node];
  if (typeof node !== 'object' || node === null) return [];
  return Object.values(node).flatMap(collectLeaves);
}

describe('cultivation log vocabulary', () => {
  it('collects the texts of the page', () => {
    expect(collectLeaves(cultivationLogMessages)).toContain(
      cultivationLogMessages.cultivationLog.page.title
    );
  });

  it.each([
    'Completa el recordatorio.',
    'Mira la agenda.',
    'Editar',
    'Es la cosecha final.',
    'El cultivo termina.',
    'Cultivo terminado'
  ])('flags «%s»', (text) => {
    expect(text).toMatch(FORBIDDEN_WORDING);
  });

  it('never suggests edits nor effects on crops, and names reminders only when deleting reopens them', () => {
    const offending = collectLeaves(cultivationLogMessages).filter((text) =>
      REOPENING_TEXTS.has(text)
        ? OTHER_FORBIDDEN_WORDING.test(text)
        : FORBIDDEN_WORDING.test(text)
    );

    expect(offending).toEqual([]);
  });
});
