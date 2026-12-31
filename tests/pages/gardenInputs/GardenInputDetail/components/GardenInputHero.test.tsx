import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import GardenInputHero from '../../../../../src/pages/gardenInputs/GardenInputDetail/components/GardenInputHero';
import { buildGardenInput } from '../../../../fixtures/gardenInputs/gardenInputFixtures';
import {
  removeShareAndClipboard,
  stubNativeShare
} from '../../../../test-utils/stubShareAndClipboard';

describe('GardenInputHero: share', () => {
  afterEach(removeShareAndClipboard);

  it('shares the record without a session and offers no editing', async () => {
    const user = userEvent.setup();
    const share = stubNativeShare();
    render(
      <GardenInputHero
        gardenInput={buildGardenInput()}
        onEdit={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole('button', { name: 'Compartir Purín de ortiga' })
    );

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Purín de ortiga en MiBancal',
        url: 'https://www.mibancal.app/garden-inputs/purin-ortiga'
      })
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });

  it.each([
    ['while it is being edited', buildGardenInput(), true],
    ['once deleted', buildGardenInput({ status: 'deleted' }), false]
  ])('cannot be shared %s', (_title, gardenInput, isEditing) => {
    render(<GardenInputHero gardenInput={gardenInput} isEditing={isEditing} />);

    expect(
      screen.queryByRole('button', { name: /Compartir/ })
    ).not.toBeInTheDocument();
  });
});
