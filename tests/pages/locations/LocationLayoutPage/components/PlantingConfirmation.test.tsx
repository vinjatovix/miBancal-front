import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { describe, expect, it, vi } from 'vitest';

import PlantingConfirmation from '../../../../../src/pages/locations/LocationLayoutPage/components/PlantingConfirmation';
import type { PlantingToConfirm } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/plantingsToConfirm';
import { ControlLockContext } from '../../../../../src/shared/hooks/controlLock';
import { SAVING_LOCK } from '../../../../test-utils/cropFieldLocks';
import {
  CONFIRM_PLANTING,
  PLANTING_BLOCKED_BY_CHANGES
} from '../../../../test-utils/plantingConfirmationPage';

const SIX_OF_ONE_DAY = plantingsOn(
  ...Array.from({ length: 6 }, () => '2026-05-10')
);

function plantingsOn(...days: readonly string[]): PlantingToConfirm[] {
  return days.map((plantedAt, index) => ({
    id: `crop-${index}`,
    bedId: 'bed-a',
    version: 1,
    plantedAt
  }));
}

function renderConfirmation(
  overrides: Partial<ComponentProps<typeof PlantingConfirmation>> = {},
  isPlanLocked = false
) {
  const onConfirm = vi.fn();
  const { container } = render(
    <ControlLockContext value={isPlanLocked}>
      <PlantingConfirmation
        plantings={SIX_OF_ONE_DAY}
        today="2026-05-20"
        hasUnsavedChanges={false}
        isConfirming={false}
        onConfirm={onConfirm}
        {...overrides}
      />
    </ControlLockContext>
  );
  return { container, onConfirm, user: userEvent.setup() };
}

function button(): HTMLElement {
  return screen.getByRole('button', { name: CONFIRM_PLANTING });
}

describe('PlantingConfirmation', () => {
  it.each<[string, readonly string[], string]>([
    [
      'six seedlings of one day',
      SIX_OF_ONE_DAY.map(({ plantedAt }) => plantedAt),
      'Para anotar en el cuaderno: 6 plantones, 10 de mayo'
    ],
    [
      'one seedling',
      ['2026-05-10'],
      'Para anotar en el cuaderno: 1 plantón, 10 de mayo'
    ],
    [
      'seedlings of several days',
      ['2026-05-12', '2026-05-08', '2026-05-10'],
      'Para anotar en el cuaderno: 3 plantones, del 8 de mayo al 12 de mayo'
    ]
  ])('tells what it will note for %s', (_, days, summary) => {
    renderConfirmation({ plantings: plantingsOn(...days) });

    expect(screen.getByText(summary)).toBeVisible();
    expect(button()).toHaveAccessibleDescription(summary);
  });

  it('confirms every seedling with one press', async () => {
    const { user, onConfirm } = renderConfirmation();

    await user.click(button());

    expect(onConfirm.mock.calls).toEqual([[SIX_OF_ONE_DAY]]);
  });

  it('is blocked with its reason while there are unsaved changes', async () => {
    const { user, onConfirm } = renderConfirmation({ hasUnsavedChanges: true });

    expect(button()).toHaveAttribute('aria-disabled', 'true');
    expect(screen.getByText(PLANTING_BLOCKED_BY_CHANGES)).toBeVisible();
    expect(button()).toHaveAccessibleDescription(
      `Para anotar en el cuaderno: 6 plantones, 10 de mayo ${PLANTING_BLOCKED_BY_CHANGES}`
    );
    await user.click(button());

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('sends nothing while the plan is locked and gives the reason of the plan', async () => {
    const { user, onConfirm } = renderConfirmation(
      { hasUnsavedChanges: true, planLock: SAVING_LOCK },
      true
    );

    expect(screen.getByText(SAVING_LOCK.reason)).toBeVisible();
    expect(
      screen.queryByText(PLANTING_BLOCKED_BY_CHANGES)
    ).not.toBeInTheDocument();
    await user.click(button());

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('sends nothing more while it confirms and keeps the focus', async () => {
    const { user, onConfirm } = renderConfirmation({ isConfirming: true });

    await user.tab();
    expect(button()).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(onConfirm).not.toHaveBeenCalled();
  });

  it('shows nothing without seedlings to confirm', () => {
    const { container } = renderConfirmation({ plantings: [] });

    expect(container).toBeEmptyDOMElement();
  });
});
