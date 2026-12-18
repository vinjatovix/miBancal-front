import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import CropRetirementDialog, {
  type CropRetirementDialogProps
} from '../../../../src/components/beds/layout/CropRetirementDialog';
import {
  planCropRetirement,
  planSeedThinning
} from '../../../../src/components/beds/layout/cropRetirementPlan';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-06';
const WARNING =
  'Puedes deshacer la retirada mientras no guardes. Después es definitiva: si el motivo o el día están mal, tendrás que volver a colocar el cultivo como nuevo.';

const tomato = buildCropPlacementItem({
  id: 'tomato',
  commonName: 'Tomate',
  enteredAt: '2026-03-01',
  growthStatus: 'growing'
});
const lettuce = buildCropPlacementItem({
  id: 'lettuce',
  commonName: 'Lechuga',
  enteredAt: '2026-05-10',
  growthStatus: 'growing'
});
const unsaved = buildCropPlacementItem({ id: 'new', isNew: true });
const future = buildCropPlacementItem({
  id: 'future',
  enteredAt: '2026-12-20'
});

function renderDialog(
  selected: readonly CropPlacementItem[] = [tomato],
  overrides: Partial<CropRetirementDialogProps> = {}
) {
  const props: CropRetirementDialogProps = {
    isOpen: true,
    plan: planCropRetirement(selected, TODAY),
    onConfirm: vi.fn(),
    onCancel: vi.fn(),
    ...overrides
  };
  render(<CropRetirementDialog {...props} />);
  return props;
}

function confirmButton() {
  return screen.getByRole('button', { name: 'Retirar del bancal' });
}

function endDayInput() {
  return screen.getByLabelText('Día de fin');
}

describe('CropRetirementDialog', () => {
  it('names the crop in the title when retiring one crop', () => {
    renderDialog();

    expect(
      screen.getByRole('dialog', { name: 'Retirar Tomate del bancal' })
    ).toBeInTheDocument();
  });

  it('counts the crops in the title when retiring several crops', () => {
    renderDialog([tomato, lettuce, unsaved]);

    expect(
      screen.getByRole('dialog', { name: 'Retirar 3 cultivos del bancal' })
    ).toBeInTheDocument();
  });

  it('offers both reasons with none checked when the plan proposes none', () => {
    renderDialog();

    const group = screen.getByRole('radiogroup', { name: 'Motivo del fin' });
    expect(group).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: 'Cosechado (cultivo terminado)' })
    ).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Muerto' })).not.toBeChecked();
  });

  it('checks the proposed reason', () => {
    renderDialog([{ ...tomato, growthStatus: 'dead' }]);

    expect(screen.getByRole('radio', { name: 'Muerto' })).toBeChecked();
  });

  it('proposes today bounded by the latest entry of the retirable crops', () => {
    renderDialog([tomato, lettuce]);

    const input = endDayInput();
    expect(input).toHaveValue(TODAY);
    expect(input).toHaveAttribute('min', '2026-05-10');
    expect(input).toHaveAttribute('max', TODAY);
    expect(input).toHaveAccessibleDescription('Entre el 10 may 2026 y hoy.');
  });

  it('explains which selected crops are not retired', () => {
    renderDialog([tomato, unsaved, future]);

    expect(
      screen.getByText(
        '1 cultivo nuevo sin guardar se quitará del plano sin registrar nada.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        '1 cultivo no se retira porque entra en el bancal después de hoy. Se queda en el plano y seleccionado.'
      )
    ).toBeInTheDocument();
  });

  it('uses the plural for several excluded crops', () => {
    renderDialog([
      tomato,
      unsaved,
      { ...unsaved, id: 'new-2' },
      future,
      { ...future, id: 'future-2' }
    ]);

    expect(
      screen.getByText(
        '2 cultivos nuevos sin guardar se quitarán del plano sin registrar nada.'
      )
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        '2 cultivos no se retiran porque entran en el bancal después de hoy. Se quedan en el plano y seleccionados.'
      )
    ).toBeInTheDocument();
  });

  it('shows no exclusions when every selected crop is retirable', () => {
    renderDialog();

    expect(screen.queryByText(/sin guardar/)).not.toBeInTheDocument();
    expect(screen.queryByText(/después de hoy/)).not.toBeInTheDocument();
  });

  it('does not confirm without a reason and explains why next to the group', async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(confirmButton());

    expect(props.onConfirm).not.toHaveBeenCalled();
    const group = screen.getByRole('radiogroup', { name: 'Motivo del fin' });
    expect(group).toHaveAttribute('aria-invalid', 'true');
    expect(group).toHaveAccessibleDescription('Elige un motivo');
    expect(screen.getByRole('alert')).toHaveTextContent('Elige un motivo');
    expect(
      screen.getByRole('radio', { name: 'Cosechado (cultivo terminado)' })
    ).toHaveFocus();
  });

  it('does not confirm a day out of range and focuses the day field', async () => {
    const user = userEvent.setup();
    const props = renderDialog([{ ...tomato, growthStatus: 'harvested' }]);

    await user.clear(endDayInput());
    await user.type(endDayInput(), '2026-02-01');
    await user.click(confirmButton());

    expect(props.onConfirm).not.toHaveBeenCalled();
    expect(endDayInput()).toHaveAttribute('aria-invalid', 'true');
    expect(endDayInput()).toHaveAccessibleDescription(
      'Entre el 01 mar 2026 y hoy. Elige un día entre el 01 mar 2026 y hoy'
    );
    expect(endDayInput()).toHaveFocus();
  });

  it('confirms the chosen reason and day', async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole('radio', { name: 'Muerto' }));
    await user.clear(endDayInput());
    await user.type(endDayInput(), '2026-11-30');
    await user.click(confirmButton());

    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: 'dead',
      endedAt: '2026-11-30'
    });
  });

  it('clears the reason error once a reason is chosen', async () => {
    const user = userEvent.setup();
    renderDialog();
    await user.click(confirmButton());

    await user.click(
      screen.getByRole('radio', { name: 'Cosechado (cultivo terminado)' })
    );

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('cancels with the cancel button and with Escape', async () => {
    const user = userEvent.setup();
    const props = renderDialog();

    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.keyboard('{Escape}');

    expect(props.onCancel).toHaveBeenCalledTimes(2);
    expect(props.onConfirm).not.toHaveBeenCalled();
  });

  it('renders nothing while closed', () => {
    renderDialog([tomato], { isOpen: false });

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('warns that the retirement is final once saved and describes the dialog with it', () => {
    renderDialog();

    expect(screen.getByText(WARNING)).toBeVisible();
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(WARNING);
  });
});

describe('CropRetirementDialog when thinning a seed', () => {
  function renderThinning() {
    return renderDialog([], { plan: planSeedThinning(lettuce, TODAY) });
  }

  it('names the action and the plant without asking for a reason', () => {
    renderThinning();

    expect(
      screen.getByRole('dialog', { name: 'Aclarar una semilla de Lechuga' })
    ).toBeInTheDocument();
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
    expect(
      screen.getByText('Queda en el historial como muerta el día que elijas.')
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Día del aclareo')).toHaveValue(TODAY);
  });

  it('confirms the thinning as dead on the chosen day', async () => {
    const user = userEvent.setup();
    const props = renderThinning();
    const day = screen.getByLabelText('Día del aclareo');

    await user.clear(day);
    await user.type(day, '2026-11-30');
    await user.click(screen.getByRole('button', { name: 'Aclarar' }));

    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: 'dead',
      endedAt: '2026-11-30'
    });
  });

  it('warns that the thinning is final once saved', () => {
    renderThinning();

    expect(
      screen.getByRole('dialog', { name: 'Aclarar una semilla de Lechuga' })
    ).toHaveAccessibleDescription(
      'Puedes deshacer el aclareo mientras no guardes. Después es definitivo: si el día está mal, tendrás que volver a sembrar la semilla como nueva.'
    );
  });
});
