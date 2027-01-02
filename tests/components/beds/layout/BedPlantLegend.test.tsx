import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import BedPlantLegend from '../../../../src/components/beds/layout/BedPlantLegend';
import { bedPlantLegend } from '../../../../src/components/beds/layout/utils/bedPlantLegend';
import { t } from '../../../../src/i18n/core/t';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';

const TODAY = '2027-01-15';

const rows = bedPlantLegend(
  [
    buildCropPlacementItem({
      id: 'a',
      plantId: 'basil',
      commonName: 'Albahaca'
    }),
    buildCropPlacementItem({
      id: 'b',
      plantId: 'basil',
      commonName: 'Albahaca',
      growthStatus: 'dead'
    }),
    buildCropPlacementItem({
      id: 'c',
      plantId: 'basil',
      commonName: 'Albahaca',
      enteredAt: '2027-03-01'
    }),
    buildCropPlacementItem({
      id: 'd',
      plantId: 'basil',
      commonName: 'Albahaca',
      enteredAt: '2027-03-01'
    }),
    buildCropPlacementItem({
      id: 'e',
      plantId: 'garlic',
      commonName: 'Ajo',
      growthStatus: 'harvested'
    })
  ],
  new Map([
    ['garlic', 2],
    ['basil', 9]
  ]),
  TODAY
);

function renderLegend(isExpanded = true) {
  const onTogglePlant = vi.fn();
  const onToggleExpanded = vi.fn();
  render(
    <BedPlantLegend
      bedName="B1"
      rows={rows}
      highlightedPlantId="garlic"
      onTogglePlant={onTogglePlant}
      isExpanded={isExpanded}
      onToggleExpanded={onToggleExpanded}
    />
  );
  return { onTogglePlant, onToggleExpanded };
}

function rowName(name: string, count: string): string {
  return t('plantLegend.row_label', { name, count });
}

describe('BedPlantLegend', () => {
  it('says how many plants there are and in what state', () => {
    renderLegend();

    expect(
      screen.getByRole('button', {
        name: rowName(
          'Albahaca',
          `4 · ${t('plantLegend.planned', { count: 2 })} · ${t('plantLegend.dead_one')}`
        )
      })
    ).toHaveTextContent('9');
  });

  it('tells which plant is highlighted and toggles the pressed one', () => {
    const { onTogglePlant } = renderLegend();
    const garlic = screen.getByRole('button', {
      name: rowName('Ajo', `1 · ${t('plantLegend.harvested_one')}`)
    });

    expect(garlic).toHaveAttribute('aria-pressed', 'true');
    fireEvent.click(garlic);

    expect(onTogglePlant).toHaveBeenCalledWith('garlic');
  });

  it('folds into its title', () => {
    const { onToggleExpanded } = renderLegend(false);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    const title = screen.getByRole('button', {
      name: t('plantLegend.title', { bed: 'B1' })
    });
    expect(title).toHaveAttribute('aria-expanded', 'false');
    fireEvent.click(title);

    expect(onToggleExpanded).toHaveBeenCalledOnce();
  });
});
