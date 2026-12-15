import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';

import LegalDocumentPage from '../../../src/pages/legal/LegalDocumentPage/LegalDocumentPage';
import {
  LEGAL_DOCUMENTS,
  type LegalDocument
} from '../../../src/shared/legal/legalDocuments';

describe('LegalDocumentPage', () => {
  beforeEach(() => {
    document.title = 'Título Anterior';
  });

  it.each(LEGAL_DOCUMENTS.map((doc) => [doc.id, doc]))(
    'renders %s with exactly one h1 and sets localized document.title, restoring it on unmount',
    async (id, doc) => {
      const source = await doc.loadSource();
      const expectedTitles: Record<string, { heading: string; title: string }> =
        {
          legalNotice: {
            heading: 'Aviso Legal',
            title: 'Aviso legal · MiBancal'
          },
          privacyPolicy: {
            heading: 'Política de Privacidad',
            title: 'Política de privacidad · MiBancal'
          },
          termsOfUse: {
            heading: 'Términos de Uso',
            title: 'Términos de uso · MiBancal'
          }
        };

      const { unmount } = render(
        <MemoryRouter>
          <LegalDocumentPage document={doc} source={source} />
        </MemoryRouter>
      );

      const h1 = screen.getByRole('heading', {
        level: 1,
        name: expectedTitles[id]?.heading
      });
      expect(h1).toBeInTheDocument();
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(document.title).toBe(expectedTitles[id]?.title);

      unmount();
      expect(document.title).toBe('Título Anterior');
    }
  );

  it('navigates from terms of use to privacy policy when clicking internal privacy link', async () => {
    const user = userEvent.setup();
    const termsDoc = LEGAL_DOCUMENTS.find((d) => d.id === 'termsOfUse');
    const privacyDoc = LEGAL_DOCUMENTS.find((d) => d.id === 'privacyPolicy');
    if (!termsDoc || !privacyDoc) {
      throw new Error('Required documents not found');
    }

    const termsSource = await termsDoc.loadSource();
    const privacySource = await privacyDoc.loadSource();

    render(
      <MemoryRouter initialEntries={['/terminos']}>
        <Routes>
          <Route
            path="/terminos"
            element={
              <LegalDocumentPage document={termsDoc} source={termsSource} />
            }
          />
          <Route
            path="/privacidad"
            element={
              <LegalDocumentPage document={privacyDoc} source={privacySource} />
            }
          />
        </Routes>
      </MemoryRouter>
    );

    const privacyLink = screen.getByRole('link', {
      name: 'Política de Privacidad'
    });
    await user.click(privacyLink);

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Política de Privacidad'
      })
    ).toBeInTheDocument();
  });

  it('verifies privacy policy renders table with columnheaders', async () => {
    const privacyDoc = LEGAL_DOCUMENTS.find((d) => d.id === 'privacyPolicy');
    if (!privacyDoc) {
      throw new Error('Privacy document not found');
    }
    const source = await privacyDoc.loadSource();

    render(
      <MemoryRouter>
        <LegalDocumentPage document={privacyDoc} source={source} />
      </MemoryRouter>
    );

    const columnHeaders = screen.getAllByRole('columnheader');
    expect(columnHeaders.length).toBeGreaterThan(0);
  });

  it('renders empty article without throwing when source is empty string and still sets document title', () => {
    const legalNotice = LEGAL_DOCUMENTS[0] as LegalDocument;

    const { container } = render(
      <MemoryRouter>
        <LegalDocumentPage document={legalNotice} source="" />
      </MemoryRouter>
    );

    const article = container.querySelector('article.legal-page');
    expect(article).toBeInTheDocument();
    expect(article?.textContent).toBe('');
    expect(document.title).toBe('Aviso legal · MiBancal');
  });
});
