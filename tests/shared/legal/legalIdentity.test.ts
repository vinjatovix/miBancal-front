import { describe, expect, it } from 'vitest';

import avisoLegalRaw from '../../../docs/legal/aviso-legal.md?raw';
import politicaPrivacidadRaw from '../../../docs/legal/politica-privacidad.md?raw';
import terminosDeUsoRaw from '../../../docs/legal/terminos-de-uso.md?raw';
import {
  LEGAL_CONTACT_EMAIL,
  LEGAL_OWNER_NAME
} from '../../../src/shared/legal/legalIdentity';

describe('legalIdentity', () => {
  it('matches owner placeholder in aviso-legal and politica-privacidad', () => {
    const expectedLine = `- **Titular:** ${LEGAL_OWNER_NAME}`;

    expect(avisoLegalRaw).toContain(expectedLine);
    expect(politicaPrivacidadRaw).toContain(expectedLine);
  });

  it('contains legal contact email in all three legal documents', () => {
    expect(avisoLegalRaw).toContain(LEGAL_CONTACT_EMAIL);
    expect(politicaPrivacidadRaw).toContain(LEGAL_CONTACT_EMAIL);
    expect(terminosDeUsoRaw).toContain(LEGAL_CONTACT_EMAIL);
  });

  it('defines exact contact email address', () => {
    expect(LEGAL_CONTACT_EMAIL).toBe('hola@mibancal.app');
  });
});
