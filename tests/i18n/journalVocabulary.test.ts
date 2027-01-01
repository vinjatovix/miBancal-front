import { describe, expect, it } from 'vitest';

import { t } from '../../src/i18n/core/t';
import { journalMessages } from '../../src/i18n/messages/journal';
import { taskTypeKey } from '../../src/pages/journal/utils/taskTypes';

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

  it.each([
    ['weeding', 'Deshierbe'],
    ['mulching', 'Acolchado'],
    ['staking', 'Entutorado'],
    ['soilPreparation', 'Preparar la tierra'],
    ['sowing', 'Siembra'],
    ['thinning', 'Aclareo'],
    ['prickingOut', 'Repicado'],
    ['seedlingPlanting', 'Trasplante desde vivero']
  ] as const)('names the %s work', (type, name) => {
    expect(t(taskTypeKey(type))).toBe(name);
  });

  it('never suggests that recording work completes a reminder', () => {
    const offending = collectLeaves(journalMessages).filter(
      suggestsCompletingReminders
    );

    expect(offending).toEqual([]);
  });
});
