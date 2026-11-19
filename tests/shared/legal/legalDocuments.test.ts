import { describe, expect, it } from 'vitest';

import {
  findLegalDocumentBySourceFile,
  LEGAL_DOCUMENTS
} from '../../../src/shared/legal/legalDocuments';

describe('legalDocuments registry', () => {
  it('contains all documents in the exact order with correct paths and label keys', () => {
    const ids = LEGAL_DOCUMENTS.map((doc) => doc.id);
    const paths = LEGAL_DOCUMENTS.map((doc) => doc.path);
    const sourceFiles = LEGAL_DOCUMENTS.map((doc) => doc.sourceFile);
    const labelKeys = LEGAL_DOCUMENTS.map((doc) => doc.labelKey);

    expect(ids).toEqual(['legalNotice', 'privacyPolicy', 'termsOfUse']);
    expect(paths).toEqual(['/legal', '/privacidad', '/terminos']);
    expect(sourceFiles).toEqual([
      'aviso-legal.md',
      'politica-privacidad.md',
      'terminos-de-uso.md'
    ]);
    expect(labelKeys).toEqual([
      'legal.nav.notice',
      'legal.nav.privacy',
      'legal.nav.terms'
    ]);
  });

  it('has unique paths and unique sourceFiles', () => {
    const paths = LEGAL_DOCUMENTS.map((doc) => doc.path);
    const sourceFiles = LEGAL_DOCUMENTS.map((doc) => doc.sourceFile);

    expect(new Set(paths).size).toBe(LEGAL_DOCUMENTS.length);
    expect(new Set(sourceFiles).size).toBe(LEGAL_DOCUMENTS.length);
  });

  it.each([
    ['politica-privacidad.md', 'privacyPolicy'],
    ['aviso-legal.md', 'legalNotice'],
    ['terminos-de-uso.md', 'termsOfUse'],
    ['otro.md', undefined]
  ] as const)(
    'findLegalDocumentBySourceFile(%s) returns %s',
    (sourceFile, expectedId) => {
      const result = findLegalDocumentBySourceFile(sourceFile);

      expect(result?.id).toBe(expectedId);
    }
  );

  it.each([
    ['legalNotice', '# Aviso Legal'],
    ['privacyPolicy', '# Política de Privacidad'],
    ['termsOfUse', '# Términos de Uso']
  ] as const)(
    'loadSource for %s starts with header %s',
    async (documentId, expectedHeading) => {
      const document = LEGAL_DOCUMENTS.find((doc) => doc.id === documentId);
      if (!document) {
        throw new Error(`Document ${documentId} not found`);
      }

      const source = await document.loadSource();
      const firstLine = source.split('\n')[0].trim();

      expect(firstLine).toBe(expectedHeading);
    }
  );
});
