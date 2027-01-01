import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import TabList, {
  type TabItem
} from '../../../../src/shared/components/TabList/TabList';

type Season = 'spring' | 'summer' | 'autumn';

const TABS: readonly TabItem<Season>[] = [
  { key: 'spring', content: 'Primavera', icon: 'sunny' },
  { key: 'summer', content: 'Verano' },
  { key: 'autumn', content: 'Otoño' }
];

function ControlledTabs({
  onChange
}: {
  readonly onChange: (tab: Season) => void;
}) {
  const [selected, setSelected] = useState<Season>('spring');
  return (
    <TabList
      label="Estaciones"
      tabs={TABS}
      selected={selected}
      onChange={(tab) => {
        onChange(tab);
        setSelected(tab);
      }}
      tabId={(tab) => `tab-${tab}`}
      panelId={(tab) => `panel-${tab}`}
      className="seasons"
    />
  );
}

function renderTabs() {
  const onChange = vi.fn();
  render(<ControlledTabs onChange={onChange} />);
  return { onChange, user: userEvent.setup() };
}

function tab(name: string): HTMLElement {
  return screen.getByRole('tab', { name });
}

describe('TabList', () => {
  it('names the group and accepts an extra class', () => {
    renderTabs();

    expect(screen.getByRole('tablist', { name: 'Estaciones' })).toHaveClass(
      'seasons'
    );
  });

  it.each([
    ['{ArrowRight}', 'summer', 'Verano'],
    ['{ArrowDown}', 'summer', 'Verano'],
    ['{ArrowLeft}', 'autumn', 'Otoño'],
    ['{ArrowUp}', 'autumn', 'Otoño']
  ])('moves from the first tab with %s to %s', async (key, next, name) => {
    const { onChange, user } = renderTabs();
    tab('Primavera').focus();

    await user.keyboard(key);

    expect(onChange).toHaveBeenCalledExactlyOnceWith(next);
    expect(tab(name)).toHaveFocus();
  });

  it('selects a tab with a click', async () => {
    const { onChange, user } = renderTabs();

    await user.click(tab('Verano'));

    expect(onChange).toHaveBeenCalledExactlyOnceWith('summer');
  });

  it('ignores other keys', async () => {
    const { onChange, user } = renderTabs();
    tab('Primavera').focus();

    await user.keyboard('{Home}');

    expect(onChange).not.toHaveBeenCalled();
  });

  it('marks only the selected tab and points each one to its panel', () => {
    renderTabs();

    expect(
      screen
        .getAllByRole('tab')
        .map((element) => [
          element.id,
          element.getAttribute('aria-controls'),
          element.getAttribute('aria-selected'),
          element.tabIndex
        ])
    ).toEqual([
      ['tab-spring', 'panel-spring', 'true', 0],
      ['tab-summer', 'panel-summer', 'false', -1],
      ['tab-autumn', 'panel-autumn', 'false', -1]
    ]);
  });

  it('shows only the content of a tab without an icon', () => {
    renderTabs();

    expect(tab('Primavera').querySelector('svg')).toBeInTheDocument();
    expect(tab('Verano').querySelector('svg')).not.toBeInTheDocument();
    expect(tab('Verano')).toHaveTextContent(/^Verano$/);
  });
});
