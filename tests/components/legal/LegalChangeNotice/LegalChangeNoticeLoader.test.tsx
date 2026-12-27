import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  createTestJwt,
  VALID_TEST_TOKEN
} from '../../../fixtures/auth/authFixtures';
import {
  getUnexpectedErrorReports,
  silenceConsoleError
} from '../../../test-utils/unexpectedErrorReports';

const TEXTS_MODULE = '../../../../src/i18n/messages/legalChange';
const NOTICE = { name: 'Cambios en los textos legales' };

function sessionOn(now: Date): string {
  vi.useFakeTimers({ toFake: ['Date'], now });
  return createTestJwt({ exp: now.getTime() / 1000 + 3600 });
}

async function renderPage(initialToken?: string) {
  const { LegalChangeNoticeLoader } =
    await import('../../../../src/components/legal/LegalChangeNotice/LegalChangeNoticeLoader');
  const { renderWithProviders } =
    await import('../../../test-utils/renderWithProviders');

  return renderWithProviders(
    <>
      <LegalChangeNoticeLoader />
      <main>Mis bancales</main>
    </>,
    { initialToken }
  );
}

describe('LegalChangeNoticeLoader', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.resetModules();
  });

  afterEach(() => {
    vi.doUnmock(TEXTS_MODULE);
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.useRealTimers();
  });

  it('shows the notice to a person with a session', async () => {
    await renderPage(VALID_TEST_TOKEN);

    expect(
      await screen.findByRole('complementary', NOTICE)
    ).toBeInTheDocument();
  });

  it('shows the notice during its whole last day', async () => {
    vi.stubEnv('VITE_LEGAL_NOTICE_UNTIL', '2027-02-12');

    await renderPage(sessionOn(new Date(2027, 1, 12, 23, 59)));

    expect(
      await screen.findByRole('complementary', NOTICE)
    ).toBeInTheDocument();
  });

  it.each([
    ['the day after the last one', '2027-02-12'],
    ['without a last day', ''],
    ['with an invalid last day', 'soon']
  ])('loads and shows nothing %s', async (_, until) => {
    vi.stubEnv('VITE_LEGAL_NOTICE_UNTIL', until);
    const loadTexts = vi.fn(() => ({}));
    vi.doMock(TEXTS_MODULE, loadTexts);

    await renderPage(sessionOn(new Date(2027, 1, 13)));
    await vi.dynamicImportSettled();

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(loadTexts).not.toHaveBeenCalled();
  });

  it('loads and shows nothing without a session', async () => {
    const loadTexts = vi.fn(() => ({}));
    vi.doMock(TEXTS_MODULE, loadTexts);

    await renderPage();
    await vi.dynamicImportSettled();

    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).toBeNull();
    expect(loadTexts).not.toHaveBeenCalled();
  });

  it('reports a failed load and keeps the rest of the page', async () => {
    const consoleError = silenceConsoleError();
    vi.doMock(TEXTS_MODULE, () => {
      throw new Error('chunk not found');
    });

    await act(async () => {
      await renderPage(VALID_TEST_TOKEN);
      await vi.dynamicImportSettled();
    });

    expect(getUnexpectedErrorReports(consoleError)).toEqual([
      expect.objectContaining({ section: 'legal-change-notice' })
    ]);
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(screen.queryByRole('complementary')).toBeNull();
  });
});
