import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { AnomalyRemediesSection } from '../../src/pages/anomalies/components/AnomalyForm/components/AnomalyRemediesSection';
import type { AnomalyRemedyFormItem } from '../../src/pages/anomalies/components/AnomalyForm/types';
import type { ActiveGardenInputOption } from '../../src/pages/anomalies/hooks/useActiveGardenInputs';
import { expectNoAxeViolations } from '../test-utils/axe';
import '../../src/i18n/messages/anomaly';

describe('AnomalyRemediesSection accessibility', () => {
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
    }
  ];

  it('has no axe violations in empty state', async () => {
    const { container } = render(
      <AnomalyRemediesSection
        remedies={[]}
        activeInputs={activeInputs}
        activeInputSlugs={new Set(['caldo-bordeles', 'jabon-potasico'])}
        onAddRemedy={vi.fn()}
        onRemoveRemedy={vi.fn()}
        onReorderRemedies={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });

  it('has no axe violations with populated remedies and sources', async () => {
    const remedies: AnomalyRemedyFormItem[] = [
      {
        id: 'r-1',
        input: 'caldo-bordeles',
        purposes: ['preventive'],
        resources: [
          {
            id: 'res-1',
            type: 'article',
            url: 'https://example.org/study',
            title: 'Ficha técnica de eficacia',
            source: 'INIA'
          }
        ]
      },
      {
        id: 'r-2',
        input: 'jabon-potasico',
        purposes: ['curative'],
        resources: []
      }
    ];

    const { container } = render(
      <AnomalyRemediesSection
        remedies={remedies}
        activeInputs={activeInputs}
        activeInputSlugs={new Set(['caldo-bordeles', 'jabon-potasico'])}
        onAddRemedy={vi.fn()}
        onRemoveRemedy={vi.fn()}
        onReorderRemedies={vi.fn()}
        onTogglePurpose={vi.fn()}
        onAddResource={vi.fn()}
        onUpdateResource={vi.fn()}
        onRemoveResource={vi.fn()}
      />
    );

    await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
  });
});
