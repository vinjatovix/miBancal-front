import { describe, expect, it } from 'vitest';

import { settingsMessages } from '../../src/i18n/messages/settings';

const { delete_account: deletionTexts } = settingsMessages.settings;

describe('texts about deleting the account', () => {
  it.each([
    ['session_notice', 'Todas tus sesiones se cierran al momento'],
    ['modal_warning', 'Se cerrarán todas tus sesiones al momento'],
    ['success_toast', 'hemos cerrado todas tus sesiones']
  ] as const)(
    'tells in %s that the sessions close now and the data goes later',
    (key, closedSessions) => {
      expect(deletionTexts[key]).toContain(closedSessions);
      expect(deletionTexts[key]).toMatch(
        /datos se borra(?:n|rán)[^.]* unas dos horas/
      );
    }
  );

  it.each(['description', 'modal_warning'] as const)(
    'tells in %s that it cannot be undone',
    (key) => {
      expect(deletionTexts[key]).toContain('No se puede deshacer');
    }
  );

  it.each(Object.entries(deletionTexts))(
    'does not say in %s that the sessions stay open',
    (_key, text) => {
      expect(text).not.toMatch(
        /sesiones[^.]*(?:expirar|dejarán de funcionar|siguen|máximo)/i
      );
    }
  );
});
