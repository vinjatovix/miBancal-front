import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { LegalChangeNoticeLoader } from '../../src/components/legal/LegalChangeNotice/LegalChangeNoticeLoader';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { expectNoAxeViolations } from '../test-utils/axe';
import { renderWithProviders } from '../test-utils/renderWithProviders';

describe.each(['light', 'dark'] as const)(
  'legal change notice a11y (%s)',
  (theme) => {
    beforeEach(() => {
      localStorage.clear();
    });

    it('has no axe violations while the notice is shown', async () => {
      const { container } = renderWithProviders(<LegalChangeNoticeLoader />, {
        initialToken: VALID_TEST_TOKEN
      });
      expect(
        await screen.findByRole('complementary', {
          name: 'Cambios en los textos legales'
        })
      ).toBeInTheDocument();

      await expectNoAxeViolations(container, { theme });
    });
  }
);
