import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import CropDetailsCard, {
  type CropDetailsCardProps
} from '../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import { CROP_DETAILS_STATUSES } from '../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import UnappliedDetailsDialog from '../../src/pages/locations/LocationLayoutPage/components/UnappliedDetailsDialog';
import { expectNoAxeViolations } from '../test-utils/axe';

const THEMES = ['light', 'dark'] as const;
const DAY_LABEL = 'Día de siembra';

function renderCard(overrides: Partial<CropDetailsCardProps> = {}): void {
  render(
    <MemoryRouter>
      <main>
        <h1>Plano</h1>
        <CropDetailsCard
          cropCount={2}
          status={CROP_DETAILS_STATUSES.ready}
          error={null}
          onRetry={vi.fn()}
          sowingDay={{
            value: '2026-12-04',
            isMixed: false,
            error: undefined,
            onChange: vi.fn()
          }}
          today="2026-12-25"
          isSaving={false}
          canApply
          onApply={vi.fn()}
          onClose={vi.fn()}
          {...overrides}
        />
      </main>
    </MemoryRouter>
  );
}

describe.each(THEMES)('crop details accessibility (%s theme)', (theme) => {
  it('has no violations while the details load', async () => {
    renderCard({ status: CROP_DETAILS_STATUSES.loading });

    expect(screen.getByLabelText(DAY_LABEL)).toBeDisabled();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations when the details cannot be loaded', async () => {
    renderCard({
      status: CROP_DETAILS_STATUSES.error,
      error: new Error('Network failure')
    });

    expect(
      screen.getByText('No se han podido cargar los datos del cultivo.')
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(DAY_LABEL)).not.toBeInTheDocument();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations with the field locked by a save', async () => {
    renderCard({ isSaving: true });

    expect(screen.getByLabelText(DAY_LABEL)).toHaveAccessibleDescription(
      'Espera a que se guarde el plano'
    );
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations with an error in the field', async () => {
    renderCard({
      sowingDay: {
        value: '',
        isMixed: false,
        error: { message: 'Elige el día de siembra' },
        onChange: vi.fn()
      }
    });

    expect(screen.getByLabelText(DAY_LABEL)).toBeInvalid();
    await expectNoAxeViolations(document.body, { theme });
  });

  it('has no violations in the question about unapplied data', async () => {
    render(
      <UnappliedDetailsDialog
        isOpen
        onApply={vi.fn()}
        onDiscard={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.getByRole('dialog', { name: '¿Aplicar los datos del cultivo?' })
    ).toBeInTheDocument();
    await expectNoAxeViolations(document.body, { theme });
  });
});
