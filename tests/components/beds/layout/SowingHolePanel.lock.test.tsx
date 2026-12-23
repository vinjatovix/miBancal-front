import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import SowingHolePanel from '../../../../src/components/beds/layout/SowingHolePanel';
import '../../../../src/i18n/messages/seeds';
import '../../../../src/i18n/messages/transplant';
import { getSeedLot } from '../../../../src/services/seedLots.service';
import { seedLotLabel } from '../../../../src/shared/utils/seedLot/seedLotPresentation';
import { VALID_TEST_TOKEN } from '../../../fixtures/auth/authFixtures';
import { buildSeedLot } from '../../../fixtures/seedLots/buildSeedLot';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/seedLots.service', () => ({
  getSeedLot: vi.fn()
}));

const lot = buildSeedLot();

function renderPanel(disabled?: boolean) {
  const actions = {
    onRemoveSeed: vi.fn(),
    onThinSeed: vi.fn(),
    onToggleSeed: vi.fn()
  };
  renderWithProviders(
    <SowingHolePanel
      count={1}
      seeds={[{ id: 'seed-1', number: 1, isSaved: true, isLiving: true }]}
      seedLotId={lot.id}
      disabled={disabled}
      {...actions}
    />,
    { initialToken: VALID_TEST_TOKEN }
  );
  return actions;
}

function controls(): readonly HTMLElement[] {
  return [
    screen.getByRole('button', { name: 'Borrar' }),
    screen.getByRole('button', { name: 'Aclarar…' }),
    screen.getByRole('checkbox')
  ];
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getSeedLot).mockResolvedValue(lot);
});

describe('SowingHolePanel lock', () => {
  it('blocks removing, thinning and marking seeds', () => {
    renderPanel(true);

    controls().forEach((control) => expect(control).toBeDisabled());
  });

  it('keeps showing the number of seeds and the lot', async () => {
    renderPanel(true);

    expect(screen.getByText('Golpe de semillas (1)')).toBeInTheDocument();
    expect(await screen.findByText(seedLotLabel(lot))).toBeInTheDocument();
  });

  it('runs its actions by default', async () => {
    const user = userEvent.setup();
    const actions = renderPanel();

    for (const control of controls()) await user.click(control);

    expect(actions.onRemoveSeed).toHaveBeenCalledExactlyOnceWith('seed-1');
    expect(actions.onThinSeed).toHaveBeenCalledExactlyOnceWith('seed-1');
    expect(actions.onToggleSeed).toHaveBeenCalledExactlyOnceWith('seed-1');
  });
});
