import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemedyItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemedyItem';
import type { AnomalyRemedyFormItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/types';

describe('AnomalyRemedyItem', () => {
  const defaultRemedy: AnomalyRemedyFormItem = {
    id: 'remedy-1',
    input: 'caldo-bordeles',
    purposes: ['preventive'],
    resources: [
      {
        id: 'res-1',
        type: 'article',
        url: 'https://example.com/caldo',
        title: 'Estudio de eficacia',
        source: 'INIA'
      }
    ]
  };

  it('renders priority badge, display name, and active purpose checkboxes', () => {
    render(
      <AnomalyRemedyItem
        remedy={defaultRemedy}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={false}
        isLast={false}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    expect(screen.getByText('#1')).toBeInTheDocument();
    expect(screen.getByText('Caldo bordelés')).toBeInTheDocument();
    expect(screen.getByLabelText('Preventivo')).toBeChecked();
    expect(screen.getByLabelText('Curativo')).not.toBeChecked();
  });

  it('renders inactive warning badge when remedy is marked as inactive', () => {
    render(
      <AnomalyRemedyItem
        remedy={defaultRemedy}
        priority={1}
        displayName="insumo-retirado"
        isInactive={true}
        isFirst={false}
        isLast={false}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    expect(screen.getByText('Inactivo / Retirado')).toBeInTheDocument();
  });

  it('calls onTogglePurpose when a purpose checkbox is clicked', async () => {
    const user = userEvent.setup();
    const onTogglePurpose = vi.fn();

    render(
      <AnomalyRemedyItem
        remedy={defaultRemedy}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={false}
        isLast={false}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={onTogglePurpose}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await user.click(screen.getByLabelText('Curativo'));

    expect(onTogglePurpose).toHaveBeenCalledWith('curative');
  });

  it('calls onRemove when delete remedy button is clicked', async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();

    render(
      <AnomalyRemedyItem
        remedy={defaultRemedy}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={false}
        isLast={false}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={onRemove}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole('button', { name: 'Eliminar remedio Caldo bordelés' })
    );

    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it('renders sources accordion summary with item count', () => {
    render(
      <AnomalyRemedyItem
        remedy={defaultRemedy}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={false}
        isLast={false}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    expect(screen.getByText('Fuentes acreditadas (1)')).toBeInTheDocument();
  });
});
