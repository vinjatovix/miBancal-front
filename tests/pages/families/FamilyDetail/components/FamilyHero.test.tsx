import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';

import { FamilyHero } from '../../../../../src/pages/families/FamilyDetail/components/FamilyHero';
import { buildFamily } from '../../../../fixtures/families/buildFamily';
import {
  removeShareAndClipboard,
  stubNativeShare
} from '../../../../test-utils/stubShareAndClipboard';

describe('FamilyHero', () => {
  const family = buildFamily();

  afterEach(removeShareAndClipboard);

  it('renders the scientific name with the scientific name style', () => {
    render(<FamilyHero family={family} />);

    expect(screen.getByText(family.scientificName)).toHaveClass(
      'scientific-name'
    );
  });

  it('does not render order nor species count as scientific names', () => {
    render(<FamilyHero family={family} />);

    expect(
      screen.getByText(family.extra!.order!, { exact: false })
    ).not.toHaveClass('scientific-name');
    expect(
      screen.getByText(String(family.extra!.speciesCount), { exact: false })
    ).not.toHaveClass('scientific-name');
  });

  it('shares the family without a session', async () => {
    const user = userEvent.setup();
    const share = stubNativeShare();
    render(<FamilyHero family={family} />);

    await user.click(screen.getByRole('button', { name: /^Compartir / }));

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        url: `https://www.mibancal.app/families/${family.slug}`
      })
    );
  });

  it('cannot be shared while it is being edited', () => {
    render(<FamilyHero family={family} isEditing />);

    expect(
      screen.queryByRole('button', { name: /Compartir/ })
    ).not.toBeInTheDocument();
  });
});
