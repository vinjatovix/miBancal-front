import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemedyItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemedyItem';
import type { AnomalyRemedyFormItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/types';

describe('AnomalyRemedyItem reorder controls', () => {
  const dummyRemedy: AnomalyRemedyFormItem = {
    id: 'r-1',
    input: 'caldo-bordeles',
    purposes: [],
    resources: []
  };

  it.each([
    {
      priority: 1,
      isFirst: true,
      isLast: false,
      expectedUp: false,
      expectedDown: true,
      scenario: 'item is first'
    },
    {
      priority: 3,
      isFirst: false,
      isLast: true,
      expectedUp: true,
      expectedDown: false,
      scenario: 'item is last'
    },
    {
      priority: 2,
      isFirst: false,
      isLast: false,
      expectedUp: true,
      expectedDown: true,
      scenario: 'item is in middle of list'
    },
    {
      priority: 1,
      isFirst: true,
      isLast: true,
      expectedUp: false,
      expectedDown: false,
      scenario: 'single item in list'
    }
  ])(
    'configures move buttons state when $scenario',
    ({ priority, isFirst, isLast, expectedUp, expectedDown }) => {
      render(
        <AnomalyRemedyItem
          remedy={dummyRemedy}
          priority={priority}
          displayName="Caldo bordelés"
          isFirst={isFirst}
          isLast={isLast}
          onMoveUp={vi.fn()}
          onMoveDown={vi.fn()}
          onRemove={vi.fn()}
          onTogglePurpose={vi.fn()}
          onAddResource={vi.fn()}
          onUpdateResource={vi.fn()}
          onRemoveResource={vi.fn()}
        />
      );

      const moveUp = screen.getByRole('button', {
        name: 'Subir prioridad de Caldo bordelés'
      });
      const moveDown = screen.getByRole('button', {
        name: 'Bajar prioridad de Caldo bordelés'
      });

      if (expectedUp) {
        expect(moveUp).toBeEnabled();
      } else {
        expect(moveUp).toBeDisabled();
      }

      if (expectedDown) {
        expect(moveDown).toBeEnabled();
      } else {
        expect(moveDown).toBeDisabled();
      }
    }
  );

  it('calls onMoveUp when Subir button is clicked', async () => {
    const user = userEvent.setup();
    const onMoveUp = vi.fn();

    render(
      <AnomalyRemedyItem
        remedy={dummyRemedy}
        priority={2}
        displayName="Caldo bordelés"
        isFirst={false}
        isLast={false}
        onMoveUp={onMoveUp}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole('button', { name: 'Subir prioridad de Caldo bordelés' })
    );

    expect(onMoveUp).toHaveBeenCalledTimes(1);
  });

  it('calls onMoveDown when Bajar button is clicked', async () => {
    const user = userEvent.setup();
    const onMoveDown = vi.fn();

    render(
      <AnomalyRemedyItem
        remedy={dummyRemedy}
        priority={2}
        displayName="Caldo bordelés"
        isFirst={false}
        isLast={false}
        onMoveUp={vi.fn()}
        onMoveDown={onMoveDown}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole('button', { name: 'Bajar prioridad de Caldo bordelés' })
    );

    expect(onMoveDown).toHaveBeenCalledTimes(1);
  });
});
