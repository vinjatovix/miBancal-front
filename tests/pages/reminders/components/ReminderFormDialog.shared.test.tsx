import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import '../../../../src/i18n/messages/journal';
import '../../../../src/i18n/messages/reminders';
import ReminderFormDialog from '../../../../src/pages/reminders/components/ReminderFormDialog/ReminderFormDialog';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

const TODAY = '2026-12-09';

describe('ReminderFormDialog (shared beds)', () => {
  it('renders shared bed option with owner and offers its crops', async () => {
    const user = userEvent.setup();
    const sharedBed = {
      id: 'b-shared',
      name: 'Bancal 1',
      locationName: 'Huerto',
      permission: 'editor' as const,
      ownerUsername: 'ana'
    };
    const crop = {
      id: 'c-1',
      bedId: 'b-shared',
      plantId: 'p-1',
      plantName: 'Tomate',
      variety: 'San Marzano',
      sownAt: '2026-05-01',
      enteredAt: '2026-05-01',
      isLiving: true
    };
    const lookup = {
      beds: [sharedBed],
      bedsById: new Map([[sharedBed.id, sharedBed]]),
      cropsById: new Map([[crop.id, crop]]),
      livingCropGroupsByBed: new Map([
        [
          'b-shared',
          [
            {
              key: 'group-1',
              bedId: 'b-shared',
              plantId: 'p-1',
              plantName: 'Tomate',
              variety: 'San Marzano',
              crops: [crop]
            }
          ]
        ]
      ])
    };

    renderWithProviders(
      <ReminderFormDialog
        dialog={{ kind: 'create' }}
        lookup={lookup}
        today={TODAY}
        onClose={() => {}}
        onSaved={() => {}}
      />
    );

    const bedSelect = screen.getByRole('combobox', { name: 'Bancal' });
    expect(
      within(bedSelect).getByRole('option', {
        name: 'Bancal 1 · Huerto (ana)'
      })
    ).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: 'Un cultivo' }));
    await user.selectOptions(bedSelect, 'Bancal 1 · Huerto (ana)');

    const cropSelect = screen.getByRole('combobox', { name: 'Cultivo' });
    expect(
      within(cropSelect).getByRole('option', {
        name: /San Marzano/
      })
    ).toBeInTheDocument();
  });

  it('renders shared error notice and calls retryShared when clicked', async () => {
    const user = userEvent.setup();
    const ownBed = {
      id: 'b-own',
      name: 'Bancal Propio',
      locationName: 'Mi Huerto',
      permission: 'owner' as const
    };
    const retryShared = vi.fn();
    const lookup = {
      beds: [ownBed],
      bedsById: new Map([[ownBed.id, ownBed]]),
      cropsById: new Map(),
      livingCropGroupsByBed: new Map(),
      sharedError: new Error('Shared error'),
      retryShared
    };

    renderWithProviders(
      <ReminderFormDialog
        dialog={{ kind: 'create' }}
        lookup={lookup}
        today={TODAY}
        onClose={() => {}}
        onSaved={() => {}}
      />
    );

    expect(
      screen.getByText('No hemos podido cargar los huertos compartidos.')
    ).toBeVisible();

    const retryBtn = screen.getByRole('button', { name: 'Reintentar' });
    await user.click(retryBtn);

    expect(retryShared).toHaveBeenCalledTimes(1);

    const bedSelect = screen.getByRole('combobox', { name: 'Bancal' });
    expect(
      within(bedSelect).getByRole('option', {
        name: 'Bancal Propio · Mi Huerto'
      })
    ).toBeInTheDocument();
  });
});
