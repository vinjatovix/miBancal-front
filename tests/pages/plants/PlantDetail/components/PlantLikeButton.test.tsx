import '@testing-library/jest-dom/vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { t } from '../../../../../src/i18n/core/t';
import { PlantLikeButton } from '../../../../../src/pages/plants/PlantDetail/components/PlantLikeButton/PlantLikeButton';
import {
  checkPlantLike,
  likePlant
} from '../../../../../src/services/plantLikes.service';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

vi.mock('../../../../../src/services/plantLikes.service', () => ({
  checkPlantLike: vi.fn(),
  likePlant: vi.fn(),
  unlikePlant: vi.fn()
}));

const mockedCheckPlantLike = vi.mocked(checkPlantLike);
const mockedLikePlant = vi.mocked(likePlant);

interface ButtonCase {
  readonly userId?: string;
  readonly likesCount: number;
}

function renderLikeButton({ userId, likesCount }: ButtonCase) {
  return renderWithProviders(
    <PlantLikeButton
      plantId="plant-1"
      userId={userId}
      likesCount={likesCount}
    />
  );
}

function NavigationSpy() {
  const location = useLocation();

  return (
    <div>
      <span data-testid="target-path">{location.pathname}</span>
      <span data-testid="target-state">{JSON.stringify(location.state)}</span>
    </div>
  );
}

describe('PlantLikeButton', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedCheckPlantLike.mockResolvedValue({ liked: false });
  });

  afterEach(() => {
    window.scrollY = 0;
  });

  it('redirects unauthenticated user to login with from location and scrollY state', async () => {
    const user = userEvent.setup();
    Object.defineProperty(window, 'scrollY', { value: 650, writable: true });

    renderWithProviders(<PlantLikeButton plantId="plant-1" likesCount={5} />, {
      route: '/plants/tomate-cherry',
      path: '/plants/tomate-cherry',
      exits: [{ path: '/login', element: <NavigationSpy /> }]
    });

    const button = screen.getByRole('button');
    await user.click(button);

    expect(screen.getByTestId('target-path').textContent).toBe('/login');
    expect(screen.getByTestId('target-state').textContent).toContain(
      '"pathname":"/plants/tomate-cherry"'
    );
    expect(screen.getByTestId('target-state').textContent).toContain(
      '"scrollY":650'
    );
  });

  it.each([
    ['the total when there are likes', 5, /tiene 5 me gusta/],
    ['the visible text without likes', 0, /Sé el primero en darle a like/]
  ])('names the button with %s', (_title, likesCount, name) => {
    renderLikeButton({ likesCount });

    expect(screen.getByRole('button', { name })).toBeEnabled();
  });

  it('counts the like of the person when the API still answers zero', async () => {
    mockedCheckPlantLike.mockResolvedValue({ liked: true });

    renderLikeButton({ userId: 'u-1', likesCount: 0 });

    const button = await screen.findByRole('button', { pressed: true });
    expect(button).toHaveTextContent(/^1$/);
    expect(button).toHaveAccessibleName(/Quitar me gusta.*tiene 1 me gusta/);
  });

  it('waits until it knows whether the user already likes the plant', () => {
    mockedCheckPlantLike.mockImplementation(() => new Promise(() => {}));

    renderLikeButton({ userId: 'u-1', likesCount: 5 });

    expect(screen.getByRole('button')).toBeDisabled();
  });

  it('can be used when the state of the like cannot be read', async () => {
    mockedCheckPlantLike.mockRejectedValue(new Error('unavailable'));

    renderLikeButton({ userId: 'u-1', likesCount: 5 });

    await waitFor(() => expect(screen.getByRole('button')).toBeEnabled());
  });

  it('warns when the API refuses the like', async () => {
    const user = userEvent.setup();
    mockedLikePlant.mockRejectedValue(new Error('refused'));
    renderLikeButton({ userId: 'u-1', likesCount: 5 });
    const button = screen.getByRole('button');
    await waitFor(() => expect(button).toBeEnabled());

    await user.click(button);

    expect(
      await screen.findByText(t('plantLikeButton.error'))
    ).toBeInTheDocument();
  });
});
