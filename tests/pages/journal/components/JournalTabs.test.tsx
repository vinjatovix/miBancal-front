import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/journal';
import JournalTabs from '../../../../src/pages/journal/components/JournalTabs/JournalTabs';
import type { JournalTab } from '../../../../src/pages/journal/utils/journalSearch';

function ControlledTabs({
  initial,
  onChange
}: {
  readonly initial: JournalTab;
  readonly onChange: (tab: JournalTab) => void;
}) {
  const [selected, setSelected] = useState(initial);
  return (
    <JournalTabs
      selected={selected}
      onChange={(tab) => {
        onChange(tab);
        setSelected(tab);
      }}
    />
  );
}

function renderTabs(initial: JournalTab = 'log') {
  const onChange = vi.fn();
  render(<ControlledTabs initial={initial} onChange={onChange} />);
  return { onChange, user: userEvent.setup() };
}

function tab(name: string): HTMLElement {
  return screen.getByRole('tab', { name });
}

describe('JournalTabs', () => {
  it('names the tab list and wires each tab to its panel', () => {
    renderTabs();

    expect(
      screen.getByRole('tablist', { name: 'Paneles del diario' })
    ).toBeInTheDocument();
    expect(tab('Cuaderno')).toHaveAttribute('id', 'journal-tab-log');
    expect(tab('Cuaderno')).toHaveAttribute(
      'aria-controls',
      'journal-panel-log'
    );
    expect(tab('Agenda')).toHaveAttribute('id', 'journal-tab-agenda');
    expect(tab('Agenda')).toHaveAttribute(
      'aria-controls',
      'journal-panel-agenda'
    );
  });

  it('marks only the selected tab and lets the keyboard reach it', () => {
    renderTabs('agenda');

    expect(tab('Agenda')).toHaveAttribute('aria-selected', 'true');
    expect(tab('Agenda')).toHaveAttribute('tabindex', '0');
    expect(tab('Cuaderno')).toHaveAttribute('aria-selected', 'false');
    expect(tab('Cuaderno')).toHaveAttribute('tabindex', '-1');
  });

  it('selects a tab with a click', async () => {
    const { onChange, user } = renderTabs();

    await user.click(tab('Agenda'));

    expect(onChange).toHaveBeenCalledWith('agenda');
    expect(tab('Agenda')).toHaveAttribute('aria-selected', 'true');
  });

  it.each(['{ArrowRight}', '{ArrowDown}'])(
    'moves to the next tab with %s and wraps at the end',
    async (key) => {
      const { onChange, user } = renderTabs();
      tab('Cuaderno').focus();

      await user.keyboard(key);
      expect(onChange).toHaveBeenLastCalledWith('agenda');
      expect(tab('Agenda')).toHaveFocus();

      await user.keyboard(key);
      expect(onChange).toHaveBeenLastCalledWith('log');
      expect(tab('Cuaderno')).toHaveFocus();
    }
  );

  it.each(['{ArrowLeft}', '{ArrowUp}'])(
    'moves to the previous tab with %s and wraps at the start',
    async (key) => {
      const { onChange, user } = renderTabs();
      tab('Cuaderno').focus();

      await user.keyboard(key);
      expect(onChange).toHaveBeenLastCalledWith('agenda');
      expect(tab('Agenda')).toHaveFocus();

      await user.keyboard(key);
      expect(onChange).toHaveBeenLastCalledWith('log');
      expect(tab('Cuaderno')).toHaveFocus();
    }
  );

  it('ignores other keys', async () => {
    const { onChange, user } = renderTabs();
    tab('Cuaderno').focus();

    await user.keyboard('{Home}');

    expect(onChange).not.toHaveBeenCalled();
  });
});
