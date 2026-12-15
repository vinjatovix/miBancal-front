import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemedyItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemedyItem';
import type { AnomalyRemedyFormItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/types';

describe('AnomalyRemedyItem inactive warning', () => {
  const dummyRemedy: AnomalyRemedyFormItem = {
    id: 'r-1',
    input: 'pesticida-prohibido',
    purposes: [],
    resources: []
  };

  it('renders inactive warning badge when isInactive is true', () => {
    render(
      <AnomalyRemedyItem
        remedy={dummyRemedy}
        priority={1}
        displayName="pesticida-prohibido"
        isInactive={true}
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

    expect(screen.getByText('Inactivo / Retirado')).toBeInTheDocument();
    expect(screen.getByText('pesticida-prohibido')).toBeInTheDocument();
  });

  it('does not render inactive warning badge when isInactive is false', () => {
    render(
      <AnomalyRemedyItem
        remedy={dummyRemedy}
        priority={1}
        displayName="Jabón potásico"
        isInactive={false}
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

    expect(screen.queryByText('Inactivo / Retirado')).not.toBeInTheDocument();
  });
});
