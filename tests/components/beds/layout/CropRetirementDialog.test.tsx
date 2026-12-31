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
import { CROP_END_REASONS } from '../../../../src/types/PlantInstance/PlantInstance';
import type { CropPlacementItem } from '../../../../src/types/PlantInstance/plantPlacementTypes';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2026-12-06';
const SURPLUS = 'Germinó, pero sobraba';
const RETIRED_SURPLUS = 'Sobraba (aclareo)';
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

  it('leaves every reason unchecked when the plan proposes none', () => {
    renderDialog();

    const group = screen.getByRole('radiogroup', { name: 'Motivo del fin' });
    expect(group).toBeInTheDocument();
    expect(
      screen.getByRole('radio', { name: 'Cosechado (cultivo terminado)' })
    ).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'Muerto' })).not.toBeChecked();
  });

  it('offers surplus plants to be retired as a thinning with its day', async () => {
    const user = userEvent.setup();
    const props = renderDialog([tomato, lettuce]);

    await user.click(screen.getByRole('radio', { name: RETIRED_SURPLUS }));
    await user.click(confirmButton());

    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: CROP_END_REASONS.thinned,
      endedAt: TODAY
    });
  });

  it('does not offer a thinning when the plan does not allow it', () => {
    renderDialog([], {
      plan: { ...planCropRetirement([tomato], TODAY), canThin: false }
    });

    expect(
      screen.queryByRole('radio', { name: RETIRED_SURPLUS })
    ).not.toBeInTheDocument();
  });

  it('never offers «No germinó»', () => {
    renderDialog();

    expect(
      screen.queryByRole('radio', { name: 'No germinó' })
    ).not.toBeInTheDocument();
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

  it.each([
    ['retiring crops', planCropRetirement([tomato], TODAY)],
    ['thinning a seed', planSeedThinning(lettuce, TODAY)]
  ])(
    'cancels %s with the cancel button and with Escape',
    async (_label, plan) => {
      const user = userEvent.setup();
      const props = renderDialog([], { plan });

      await user.click(screen.getByRole('button', { name: 'Cancelar' }));
      expect(props.onCancel).toHaveBeenCalledTimes(1);
      await user.keyboard('{Escape}');

      expect(props.onCancel).toHaveBeenCalledTimes(2);
      expect(props.onConfirm).not.toHaveBeenCalled();
    }
  );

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
  function renderThinning(seed: CropPlacementItem = lettuce) {
    return renderDialog([], { plan: planSeedThinning(seed, TODAY) });
  }

  function thinningDay() {
    return screen.getByLabelText('Día del aclareo');
  }

  function thinButton() {
    return screen.getByRole('button', { name: 'Aclarar' });
  }

  it('asks what happened to the seed, with nothing chosen and no day', () => {
    renderThinning();

    expect(
      screen.getByRole('dialog', { name: 'Aclarar una semilla de Lechuga' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('radiogroup', { name: 'Qué ha pasado con la semilla' })
    ).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    for (const option of screen.getAllByRole('radio')) {
      expect(option).not.toBeChecked();
    }
    expect(screen.queryByLabelText(/^Día/)).not.toBeInTheDocument();
  });

  it('confirms a surplus seed with the proposed day', async () => {
    const user = userEvent.setup();
    const props = renderThinning();

    await user.click(screen.getByRole('radio', { name: SURPLUS }));
    expect(thinningDay()).toHaveValue(TODAY);
    expect(thinningDay()).toHaveAttribute('min', '2026-05-10');
    await user.click(thinButton());

    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: CROP_END_REASONS.thinned,
      endedAt: TODAY
    });
  });

  it('confirms a seed that did not germinate without asking for the day', async () => {
    const user = userEvent.setup();
    const props = renderThinning();

    await user.click(screen.getByRole('radio', { name: 'No germinó' }));
    expect(screen.queryByLabelText(/^Día/)).not.toBeInTheDocument();
    await user.click(thinButton());

    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: CROP_END_REASONS.notGerminated
    });
  });

  it('shows the error next to a day before the entry and confirms nothing', async () => {
    const user = userEvent.setup();
    const props = renderThinning();
    await user.click(screen.getByRole('radio', { name: SURPLUS }));

    await user.clear(thinningDay());
    await user.type(thinningDay(), '2026-05-09');
    await user.click(thinButton());

    expect(props.onConfirm).not.toHaveBeenCalled();
    expect(thinningDay()).toHaveAccessibleDescription(
      'Entre el 10 may 2026 y hoy. Elige un día entre el 10 may 2026 y hoy'
    );
    expect(thinningDay()).toHaveFocus();
  });

  it('forgets a wrong day when the seed did not germinate', async () => {
    const user = userEvent.setup();
    const props = renderThinning();
    await user.click(screen.getByRole('radio', { name: SURPLUS }));
    await user.clear(thinningDay());
    await user.click(thinButton());

    await user.click(screen.getByRole('radio', { name: 'No germinó' }));
    await user.click(thinButton());

    expect(props.onConfirm).toHaveBeenCalledExactlyOnceWith({
      reason: CROP_END_REASONS.notGerminated
    });
  });

  it('explains why a seed that enters after today cannot be surplus', () => {
    renderThinning(future);
    const surplus = screen.getByRole('radio', { name: SURPLUS });

    expect(surplus).toBeDisabled();
    expect(surplus).toHaveAccessibleDescription(
      'No disponible: la semilla entra en el bancal después de hoy.'
    );
    expect(screen.getByRole('radio', { name: 'No germinó' })).toBeEnabled();
  });

  it('asks for a reason and focuses the first one instead of confirming', async () => {
    const user = userEvent.setup();
    const props = renderThinning();

    await user.click(thinButton());

    expect(props.onConfirm).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('Elige un motivo');
    expect(
      screen.getByRole('radio', { name: 'Germinó, pero sobraba' })
    ).toHaveFocus();
  });

  it('clears the missing reason error once a reason is chosen', async () => {
    const user = userEvent.setup();
    renderThinning();
    await user.click(thinButton());
    const error = screen.getByRole('alert');

    await user.click(screen.getByRole('radio', { name: 'No germinó' }));

    expect(error).not.toBeInTheDocument();
  });

  it('warns that the thinning is final once saved', () => {
    renderThinning();

    expect(
      screen.getByRole('dialog', { name: 'Aclarar una semilla de Lechuga' })
    ).toHaveAccessibleDescription(
      'Puedes deshacer el aclareo mientras no guardes. Después es definitivo: si el motivo o el día están mal, tendrás que volver a sembrar la semilla como nueva.'
    );
  });
});
