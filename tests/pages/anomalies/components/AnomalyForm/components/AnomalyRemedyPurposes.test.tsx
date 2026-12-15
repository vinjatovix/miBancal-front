import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemedyItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemedyItem';
import type { AnomalyRemedyFormItem } from '../../../../../../src/pages/anomalies/components/AnomalyForm/types';
import type { RemedyPurpose } from '../../../../../../src/types/Anomaly/Anomaly';

describe('AnomalyRemedyItem agronomic purposes', () => {
  const baseRemedy: AnomalyRemedyFormItem = {
    id: 'r-1',
    input: 'extracto-cola-caballo',
    purposes: [],
    resources: []
  };

  it('renders unchecked when neither purpose is selected', () => {
    render(
      <AnomalyRemedyItem
        remedy={baseRemedy}
        priority={1}
        displayName="Extracto de cola de caballo"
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

    expect(screen.getByLabelText('Preventivo')).not.toBeChecked();
    expect(screen.getByLabelText('Curativo')).not.toBeChecked();
  });

  it('renders both checked when both purposes are selected', () => {
    const bothRemedy: AnomalyRemedyFormItem = {
      ...baseRemedy,
      purposes: ['preventive', 'curative']
    };

    render(
      <AnomalyRemedyItem
        remedy={bothRemedy}
        priority={1}
        displayName="Extracto de cola de caballo"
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

    expect(screen.getByLabelText('Preventivo')).toBeChecked();
    expect(screen.getByLabelText('Curativo')).toBeChecked();
  });

  it.each<[string, RemedyPurpose]>([
    ['Preventivo', 'preventive'],
    ['Curativo', 'curative']
  ])(
    'calls onTogglePurpose with %s when checkbox is toggled',
    async (label, expectedPurpose) => {
      const user = userEvent.setup();
      const onTogglePurpose = vi.fn();

      render(
        <AnomalyRemedyItem
          remedy={baseRemedy}
          priority={1}
          displayName="Extracto de cola de caballo"
          isFirst={true}
          isLast={true}
          onMoveUp={vi.fn()}
          onMoveDown={vi.fn()}
          onRemove={vi.fn()}
          onTogglePurpose={onTogglePurpose}
          onAddResource={vi.fn()}
          onUpdateResource={vi.fn()}
          onRemoveResource={vi.fn()}
        />
      );

      await user.click(screen.getByLabelText(label));

      expect(onTogglePurpose).toHaveBeenCalledWith(expectedPurpose);
    }
  );
});
