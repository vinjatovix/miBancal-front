import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import MainLayout from '../../../src/components/layout/MainLayout';
import { t } from '../../../src/i18n/core/t';
import { AuthProvider } from '../../../src/shared/auth/AuthContext';
import { setStoredToken } from '../../../src/shared/auth/session';
import { ThemeProvider } from '../../../src/shared/theme';
import { VALID_TEST_TOKEN } from '../../fixtures/auth/authFixtures';

const mockScrollRestoration = vi.fn();

vi.mock('react-router-dom', async () => {
  const actual =
    await vi.importActual<typeof import('react-router-dom')>(
      'react-router-dom'
    );
  return {
    ...actual,
    ScrollRestoration: () => {
      mockScrollRestoration();
      return null;
    }
  };
});

function renderMainLayout(initialPath = '/') {
  const router = createMemoryRouter(
    [
      {
        path: '/',
        element: (
          <AuthProvider>
            <ThemeProvider>
              <MainLayout />
            </ThemeProvider>
          </AuthProvider>
        ),
        children: [
          {
            index: true,
            element: <div>Contenido de prueba</div>
          },
          {
            path: 'plants',
            element: <div>Catálogo de prueba</div>
          }
        ]
      }
    ],
    { initialEntries: [initialPath] }
  );

  return render(<RouterProvider router={router} />);
}

describe('MainLayout', () => {
  beforeEach(() => {
    localStorage.clear();
    mockScrollRestoration.mockClear();
  });

  it('renders banner landmark and main content landmark', () => {
    renderMainLayout();

    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
  });

  it('renders brand logo link pointing to home', () => {
    renderMainLayout();

    const brandLink = screen.getByRole('link', { name: /MiBancal/i });
    expect(brandLink).toBeInTheDocument();
    expect(brandLink).toHaveAttribute('href', '/');
  });

  it('renders account menu toggle button with accessibility attributes', () => {
    renderMainLayout();

    const toggleButton = screen.getByRole('button', {
      name: 'Menú de cuenta y configuración'
    });
    expect(toggleButton).toBeInTheDocument();
    expect(toggleButton).toHaveAttribute('aria-expanded', 'false');
    expect(toggleButton).toHaveAttribute('aria-haspopup', 'true');
    expect(toggleButton).toHaveAttribute(
      'aria-controls',
      'account-dropdown-menu'
    );
  });

  it('opens account dropdown menu when toggle button is clicked', async () => {
    const user = userEvent.setup();
    renderMainLayout();

    const toggleButton = screen.getByRole('button', {
      name: 'Menú de cuenta y configuración'
    });
    await user.click(toggleButton);

    expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it.each([['ArrowDown'], ['ArrowUp']])(
    'opens account dropdown menu when %s is pressed on toggle button',
    (key) => {
      renderMainLayout();

      const toggleButton = screen.getByRole('button', {
        name: 'Menú de cuenta y configuración'
      });
      fireEvent.keyDown(toggleButton, { key });

      expect(toggleButton).toHaveAttribute('aria-expanded', 'true');
      expect(screen.getByRole('menu')).toBeInTheDocument();
    }
  );

  it('renders child route content inside app-content', () => {
    renderMainLayout();

    expect(screen.getByText('Contenido de prueba')).toBeInTheDocument();
  });

  it('renders navigation rail with plant and family links', () => {
    renderMainLayout();

    const rail = screen.getByRole('navigation', {
      name: 'Navegación principal'
    });
    const plantsLink = within(rail).getByRole('link', { name: /Plantas/i });
    const familiesLink = within(rail).getByRole('link', { name: /Familias/i });

    expect(rail).toBeInTheDocument();
    expect(plantsLink).toHaveAttribute('href', '/plants');
    expect(familiesLink).toHaveAttribute('href', '/families');
  });

  it('renders bottom navigation landmark in layout with navigation links', () => {
    renderMainLayout();

    const bottomNav = screen.getByRole('navigation', {
      name: 'Navegación inferior'
    });
    const plantsLink = within(bottomNav).getByRole('link', {
      name: /Plantas/i
    });
    const familiesLink = within(bottomNav).getByRole('link', {
      name: /Familias/i
    });

    expect(bottomNav).toBeInTheDocument();
    expect(plantsLink).toHaveAttribute('href', '/plants');
    expect(familiesLink).toHaveAttribute('href', '/families');
  });

  it('draws its icons without asking for the svg file', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    const { container } = renderMainLayout();

    await userEvent.click(
      screen.getByRole('button', { name: 'Menú de cuenta y configuración' })
    );

    expect(container.querySelectorAll('svg.icon').length).toBeGreaterThan(10);
    expect(container.querySelector('use')).toBeNull();
  });

  it('invokes ScrollRestoration component', () => {
    renderMainLayout();

    expect(mockScrollRestoration).toHaveBeenCalledTimes(1);
  });

  it('renders theme toggle button in header with accessibility attributes', () => {
    renderMainLayout();

    const themeToggle = screen.getByRole('button', {
      name: /tema/i
    });
    expect(themeToggle).toBeInTheDocument();
    expect(themeToggle).toHaveClass('theme-toggle');
  });

  it('shows the legal change notice to a person with a session', async () => {
    setStoredToken(VALID_TEST_TOKEN);
    renderMainLayout();

    expect(
      await screen.findByRole('complementary', {
        name: 'Cambios en los textos legales'
      })
    ).toBeInTheDocument();
  });

  it('applies the title of the mounted route', () => {
    renderMainLayout('/plants');

    expect(document.title).toBe(t('seo.routes.plants.title'));
  });
});
