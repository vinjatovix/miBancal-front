import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemediesSection } from '../../../../../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemediesSection';
import type { AnomalyRemedyFormItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/types';
import type { ActiveGardenInputOption } from '../../../../../../src/pages/anomalies/hooks/useActiveGardenInputs';

describe('AnomalyRemediesSection', () => {
  const activeInputs: ActiveGardenInputOption[] = [
    {
      id: 'inp-1',
      slug: 'caldo-bordeles',
      name: 'Caldo bordelés',
      category: 'defense'
    },
    {
      id: 'inp-2',
      slug: 'jabon-potasico',
      name: 'Jabón potásico',
      category: 'defense'
    }
  ];

  const defaultProps = {
    remedies: [] as AnomalyRemedyFormItem[],
    activeInputs,
    activeInputSlugs: new Set(['caldo-bordeles', 'jabon-potasico']),
    onAddRemedy: vi.fn(),
    onRemoveRemedy: vi.fn(),
    onReorderRemedies: vi.fn(),
    onTogglePurpose: vi.fn(),
    onAddResource: vi.fn(),
    onUpdateResource: vi.fn(),
    onRemoveResource: vi.fn()
  };

  it('renders empty state message when remedies list is empty', () => {
    render(<AnomalyRemediesSection {...defaultProps} />);

    expect(
      screen.getByText('No hay remedios vinculados a esta anomalía.')
    ).toBeInTheDocument();
  });

  it('renders remedy cards when remedies are present', () => {
    const remedies: AnomalyRemedyFormItem[] = [
      {
        id: 'r-1',
        input: 'caldo-bordeles',
        purposes: ['preventive'],
        resources: []
      }
    ];

    render(<AnomalyRemediesSection {...defaultProps} remedies={remedies} />);

    expect(screen.getByText('Caldo bordelés')).toBeInTheDocument();
    expect(
      screen.queryByText('No hay remedios vinculados a esta anomalía.')
    ).not.toBeInTheDocument();
  });

  it('allows selecting an active input and adding it as remedy', async () => {
    const user = userEvent.setup();
    const onAddRemedy = vi.fn();

    render(
      <AnomalyRemediesSection {...defaultProps} onAddRemedy={onAddRemedy} />
    );

    const select = screen.getByLabelText('Insumo del catálogo');
    await user.selectOptions(select, 'jabon-potasico');

    const addBtn = screen.getByRole('button', { name: 'Vincular remedio' });
    await user.click(addBtn);

    expect(onAddRemedy).toHaveBeenCalledWith('jabon-potasico');
  });

  it('excludes already linked inputs from the select options', () => {
    const remedies: AnomalyRemedyFormItem[] = [
      {
        id: 'r-1',
        input: 'caldo-bordeles',
        purposes: ['preventive'],
        resources: []
      }
    ];

    render(<AnomalyRemediesSection {...defaultProps} remedies={remedies} />);

    const select = screen.getByLabelText('Insumo del catálogo');
    const options = Array.from(select.querySelectorAll('option')).map(
      (opt) => opt.value
    );

    expect(options).not.toContain('caldo-bordeles');
    expect(options).toContain('jabon-potasico');
  });

  it('disables add button when max limit of 200 remedies is reached', () => {
    const remedies: AnomalyRemedyFormItem[] = Array.from(
      { length: 200 },
      (_, i) => ({
        id: `r-${i}`,
        input: `insumo-${i}`,
        purposes: [],
        resources: []
      })
    );

    render(<AnomalyRemediesSection {...defaultProps} remedies={remedies} />);

    const addBtn = screen.getByRole('button', { name: 'Vincular remedio' });

    expect(addBtn).toBeDisabled();
    expect(
      screen.getByText('Se ha alcanzado el límite de 200 remedios.')
    ).toBeInTheDocument();
  }, 15_000);

  it('renders section error message when error prop is passed', () => {
    render(
      <AnomalyRemediesSection
        {...defaultProps}
        error="Debes retirar los remedios inactivos antes de guardar."
      />
    );

    expect(
      screen.getByText('Debes retirar los remedios inactivos antes de guardar.')
    ).toBeInTheDocument();
  });
});
