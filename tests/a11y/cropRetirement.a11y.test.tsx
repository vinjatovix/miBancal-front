import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, it, vi } from 'vitest';

import CropRetirementDialog from '../../src/components/beds/layout/CropRetirementDialog';
import LayoutSelectionActionBar from '../../src/components/beds/layout/LayoutSelectionActionBar';
import { planCropRetirement } from '../../src/components/beds/layout/cropRetirementPlan';
import { buildCropPlacementItem } from '../fixtures/plantInstances/buildPlantInstance';
import { expectNoAxeViolations } from '../test-utils/axe';
import '../../src/i18n/messages/beds';

const TODAY = '2026-12-06';

const plan = planCropRetirement(
  [
    buildCropPlacementItem({
      id: 'tomato',
      commonName: 'Tomate',
      enteredAt: '2026-03-01'
    }),
    buildCropPlacementItem({ id: 'new', isNew: true }),
    buildCropPlacementItem({ id: 'future', enteredAt: '2026-12-20' })
  ],
  TODAY
);

function renderDialog() {
  return render(
    <CropRetirementDialog
      isOpen
      plan={plan}
      onConfirm={vi.fn()}
      onCancel={vi.fn()}
    />
  );
}

describe('crop retirement a11y', () => {
  it.each(['light', 'dark'] as const)(
    'has no axe violations with the dialog open (%s)',
    async (theme) => {
      renderDialog();

      await expectNoAxeViolations(document.body, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations with validation errors shown (%s)',
    async (theme) => {
      const user = userEvent.setup();
      renderDialog();
      await user.clear(screen.getByLabelText('Día de fin'));
      await user.click(
        screen.getByRole('button', { name: 'Retirar del bancal' })
      );

      await expectNoAxeViolations(document.body, { theme });
    }
  );

  it.each(['light', 'dark'] as const)(
    'has no axe violations in the selection bar offering to retire (%s)',
    async (theme) => {
      const { container } = render(
        <LayoutSelectionActionBar
          count={1}
          onDuplicate={vi.fn()}
          onDelete={vi.fn()}
          onClear={vi.fn()}
          selectedCrops={[{ name: 'Tomate', status: 'growing' }]}
          onChangeCropStatus={vi.fn()}
          canRetire
          onRetire={vi.fn()}
        />
      );

      await expectNoAxeViolations(container, { theme });
    }
  );
});
