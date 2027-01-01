import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import InvitationsPage from '../../src/pages/locationSharing/InvitationsPage';
import LocationSharingPage from '../../src/pages/locationSharing/LocationSharingPage';
import { getLocationForEdit } from '../../src/services/locations.service';
import {
  getInvitedEmails,
  getLocationEditors,
  getLocationInvitations
} from '../../src/services/locationSharing.service';
import { VALID_TEST_TOKEN } from '../fixtures/auth/authFixtures';
import { buildLocation } from '../fixtures/locations/buildLocation';
import {
  buildInvitedEmail,
  buildLocationEditor,
  buildLocationInvitation
} from '../fixtures/locationSharing/buildLocationSharing';
import { expectNoAxeViolations } from '../test-utils/axe';
import { renderWithProviders } from '../test-utils/renderWithProviders';

vi.mock('../../src/services/locations.service', () => ({
  getLocationForEdit: vi.fn()
}));

vi.mock('../../src/services/locationSharing.service', () => ({
  acceptLocationInvitation: vi.fn(),
  declineLocationInvitation: vi.fn(),
  getInvitedEmails: vi.fn(),
  getLocationEditors: vi.fn(),
  getLocationInvitations: vi.fn(),
  inviteToLocation: vi.fn(),
  revokeLocationEditor: vi.fn(),
  withdrawInvitedEmail: vi.fn()
}));

beforeEach(() => {
  vi.mocked(getLocationForEdit).mockResolvedValue({
    location: buildLocation(),
    etag: '"1"'
  });
  vi.mocked(getInvitedEmails).mockResolvedValue([buildInvitedEmail()]);
  vi.mocked(getLocationEditors).mockResolvedValue([buildLocationEditor()]);
  vi.mocked(getLocationInvitations).mockResolvedValue([
    buildLocationInvitation()
  ]);
});

describe.each(['light', 'dark'] as const)(
  'location sharing a11y (%s)',
  (theme) => {
    it('has no axe violations in the invitations', async () => {
      const { container } = renderWithProviders(<InvitationsPage />, {
        initialToken: VALID_TEST_TOKEN
      });

      expect(await screen.findByRole('listitem')).toBeVisible();
      await expectNoAxeViolations(container, { theme });
    });

    it('has no axe violations in the sharing page', async () => {
      const { container } = renderWithProviders(<LocationSharingPage />, {
        path: '/locations/:id/sharing',
        route: '/locations/loc-1/sharing',
        initialToken: VALID_TEST_TOKEN
      });

      await waitFor(() =>
        expect(screen.getAllByRole('listitem')).toHaveLength(2)
      );
      await expectNoAxeViolations(container, { theme });
    });
  }
);
