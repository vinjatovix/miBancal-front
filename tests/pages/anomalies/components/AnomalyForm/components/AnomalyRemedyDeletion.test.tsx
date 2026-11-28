import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemediesSection } from '../../../../../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemediesSection';
import type { AnomalyRemedyFormItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/types';
import type { ActiveGardenInputOption } from '../../../../../../src/pages/anomalies/hooks/useActiveGardenInputs';

function TestRemediesListWrapper({
  initialRemedies
}: {
  readonly initialRemedies: AnomalyRemedyFormItem[];
}) {
  const [remedies, setRemedies] =
    useState<AnomalyRemedyFormItem[]>(initialRemedies);

  const activeInputs: ActiveGardenInputOption[] = [
    {
      id: 'i-1',
      slug: 'caldo-bordeles',
      name: 'Caldo bordelés',
      category: 'defense'
    },
    {
      id: 'i-2',
      slug: 'jabon-potasico',
      name: 'Jabón potásico',
      category: 'defense'
    },
    {
      id: 'i-3',
      slug: 'tierra-diatomeas',
      name: 'Tierra de diatomeas',
      category: 'defense'
    }
  ];

  return (
    <AnomalyRemediesSection
      remedies={remedies}
      activeInputs={activeInputs}
      activeInputSlugs={
        new Set(['caldo-bordeles', 'jabon-potasico', 'tierra-diatomeas'])
      }
      onAddRemedy={vi.fn()}
      onRemoveRemedy={(id) =>
        setRemedies((prev) => prev.filter((r) => r.id !== id))
      }
      onReorderRemedies={vi.fn()}
      onTogglePurpose={vi.fn()}
      onAddResource={vi.fn()}
      onUpdateResource={vi.fn()}
      onRemoveResource={vi.fn()}
    />
  );
}

describe('AnomalyRemediesSection deletion and priority recalculation', () => {
  it('calls onRemoveRemedy with exact remedy UUID when delete button is clicked', async () => {
    const user = userEvent.setup();
    const onRemoveRemedy = vi.fn();
    const remedies: AnomalyRemedyFormItem[] = [
      {
        id: 'uuid-1',
        input: 'caldo-bordeles',
        purposes: [],
        resources: []
      }
    ];

    render(
      <AnomalyRemediesSection
        remedies={remedies}
        activeInputs={[
          {
            id: 'i-1',
            slug: 'caldo-bordeles',
            name: 'Caldo bordelés',
            category: 'defense'
          }
        ]}
        onAddRemedy={vi.fn()}
        onRemoveRemedy={onRemoveRemedy}
        onReorderRemedies={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole('button', { name: 'Eliminar remedio Caldo bordelés' })
    );

    expect(onRemoveRemedy).toHaveBeenCalledWith('uuid-1');
  });

  it('recalculates priorities 1..N after removing an item from the list', async () => {
    const user = userEvent.setup();
    const initialRemedies: AnomalyRemedyFormItem[] = [
      {
        id: 'uuid-1',
        input: 'caldo-bordeles',
        purposes: [],
        resources: []
      },
      {
        id: 'uuid-2',
        input: 'jabon-potasico',
        purposes: [],
        resources: []
      },
      {
        id: 'uuid-3',
        input: 'tierra-diatomeas',
        purposes: [],
        resources: []
      }
    ];

    render(<TestRemediesListWrapper initialRemedies={initialRemedies} />);

    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('#2')).toBeInTheDocument();
    expect(screen.getByText('#3')).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Eliminar remedio Jabón potásico' })
    );

    const list = screen.getByRole('list');
    expect(within(list).queryByText('Jabón potásico')).not.toBeInTheDocument();
    expect(within(list).getByText('Caldo bordelés')).toBeInTheDocument();
    expect(within(list).getByText('Tierra de diatomeas')).toBeInTheDocument();

    const priorityBadges = screen.getAllByText(/^#[1-9]/);
    expect(priorityBadges).toHaveLength(2);
    expect(priorityBadges[0]).toHaveTextContent('#1');
    expect(priorityBadges[1]).toHaveTextContent('#2');
  });

  it('displays empty state when all remedies are deleted', async () => {
    const user = userEvent.setup();
    const initialRemedies: AnomalyRemedyFormItem[] = [
      {
        id: 'uuid-1',
        input: 'caldo-bordeles',
        purposes: [],
        resources: []
      }
    ];

    render(<TestRemediesListWrapper initialRemedies={initialRemedies} />);

    await user.click(
      screen.getByRole('button', { name: 'Eliminar remedio Caldo bordelés' })
    );

    expect(
      screen.getByText('No hay remedios vinculados a esta anomalía.')
    ).toBeInTheDocument();
  });
});
