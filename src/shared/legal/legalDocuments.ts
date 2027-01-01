import type { I18nKey } from '../../i18n/core/types';

export const TERMS_OF_USE_VERSION = '2026-12-28';
export const PRIVACY_POLICY_VERSION = '2027-01-01';

export type LegalDocumentId = 'legalNotice' | 'privacyPolicy' | 'termsOfUse';

export interface LegalDocument {
  readonly id: LegalDocumentId;
  readonly path: '/legal' | '/privacidad' | '/terminos';
  readonly sourceFile:
    'aviso-legal.md' | 'politica-privacidad.md' | 'terminos-de-uso.md';
  readonly labelKey: I18nKey;
  readonly loadSource: () => Promise<string>;
}

export const LEGAL_DOCUMENTS: readonly LegalDocument[] = [
  {
    id: 'legalNotice',
    path: '/legal',
    sourceFile: 'aviso-legal.md',
    labelKey: 'legal.nav.notice',
    loadSource: () =>
      import('../../../docs/legal/aviso-legal.md?raw').then((m) => m.default)
  },
  {
    id: 'privacyPolicy',
    path: '/privacidad',
    sourceFile: 'politica-privacidad.md',
    labelKey: 'legal.nav.privacy',
    loadSource: () =>
      import('../../../docs/legal/politica-privacidad.md?raw').then(
        (m) => m.default
      )
  },
  {
    id: 'termsOfUse',
    path: '/terminos',
    sourceFile: 'terminos-de-uso.md',
    labelKey: 'legal.nav.terms',
    loadSource: () =>
      import('../../../docs/legal/terminos-de-uso.md?raw').then(
        (m) => m.default
      )
  }
];

export function findLegalDocumentBySourceFile(
  file: string
): LegalDocument | undefined {
  return LEGAL_DOCUMENTS.find((doc) => doc.sourceFile === file);
}
