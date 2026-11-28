import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemedyItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemedyItem';
import type { AnomalyRemedyFormItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/types';

describe('AnomalyRemedyItem sources form', () => {
  const remedyWithSource: AnomalyRemedyFormItem = {
    id: 'r-1',
    input: 'caldo-bordeles',
    purposes: [],
    resources: [
      {
        id: 'res-1',
        type: 'article',
        url: 'https://example.org/study',
        title: 'Estudio de eficacia',
        source: 'INIA'
      }
    ]
  };

  it('renders all source fields: URL, type select, title, and organization', () => {
    render(
      <AnomalyRemedyItem
        remedy={remedyWithSource}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={true}
        isLast={true}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    expect(
      screen.getByDisplayValue('https://example.org/study')
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue('Artículo')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Estudio de eficacia')).toBeInTheDocument();
    expect(screen.getByDisplayValue('INIA')).toBeInTheDocument();
  });

  it('calls onAddResource when clicking add source button', async () => {
    const user = userEvent.setup();
    const onAddResource = vi.fn();

    render(
      <AnomalyRemedyItem
        remedy={remedyWithSource}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={true}
        isLast={true}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={onAddResource}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await user.click(
      screen.getByRole('button', { name: 'Añadir fuente acreditada' })
    );

    expect(onAddResource).toHaveBeenCalledTimes(1);
  });

  it('calls onUpdateResource when editing resource fields', async () => {
    const user = userEvent.setup();
    const onUpdateResource = vi.fn();

    render(
      <AnomalyRemedyItem
        remedy={remedyWithSource}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={true}
        isLast={true}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={onUpdateResource}
        onRemoveResource={vi.fn()}
      />
    );

    const typeSelect = screen.getByLabelText('Tipo de recurso');
    await user.selectOptions(typeSelect, 'video');

    expect(onUpdateResource).toHaveBeenCalledWith('res-1', { type: 'video' });
  });

  it('calls onRemoveResource when clicking remove source button', async () => {
    const user = userEvent.setup();
    const onRemoveResource = vi.fn();

    render(
      <AnomalyRemedyItem
        remedy={remedyWithSource}
        priority={1}
        displayName="Caldo bordelés"
        isFirst={true}
        isLast={true}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
        onRemove={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={onRemoveResource}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Eliminar fuente' }));

    expect(onRemoveResource).toHaveBeenCalledWith('res-1');
  });
});
