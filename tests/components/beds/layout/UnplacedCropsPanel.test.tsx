import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import UnplacedCropsPanel, {
  type UnplacedCropsPanelProps
} from '../../../../src/components/beds/layout/UnplacedCropsPanel';

const TOMATO_BED = {
  bedId: 'bed-1',
  bedName: 'Bancal 1',
  crops: [{ id: 'c1', plantName: 'Tomate' }]
};
const MIXED_BED = {
  bedId: 'bed-2',
  bedName: 'Maceta',
  crops: [
    { id: 'c2', plantName: 'Albahaca' },
    { id: 'c3', plantName: 'Tomate' },
    { id: 'c4', plantName: 'Albahaca' }
  ]
};
const CHOOSE = 'Marca los que quieras colocar';
const EVERY_CROP = /^Seleccionar todos/;

function renderPanel(overrides: Partial<UnplacedCropsPanelProps> = {}) {
  const props: UnplacedCropsPanelProps = {
    groups: [TOMATO_BED, MIXED_BED],
    selectedIds: new Set(),
    onToggle: vi.fn(),
    ...overrides
  };
  const view = render(<UnplacedCropsPanel {...props} />);
  return { ...view, props };
}

function group(name: string) {
  return within(screen.getByRole('group', { name }));
}

describe('UnplacedCropsPanel', () => {
  it('shows one group per bed', () => {
    renderPanel();

    expect(
      screen.getByRole('region', { name: 'Cultivos sin sitio' })
    ).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Bancal 1' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Maceta' })).toBeInTheDocument();
  });

  it('keeps the name of the list when its title is hidden', () => {
    renderPanel({ isTitleHidden: true });

    expect(
      screen.getByRole('region', { name: 'Cultivos sin sitio' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: 'Cultivos sin sitio' })
    ).toHaveClass('sr-only');
  });

  it('shows each crop once, as a button with its name', () => {
    renderPanel();

    const rows = group('Maceta').getAllByRole('listitem');
    expect(rows.map((row) => row.textContent)).toEqual([
      'Albahaca',
      'Tomate',
      'Albahaca'
    ]);
    rows.forEach((row) =>
      expect(within(row).getByRole('button')).toHaveTextContent(row.textContent)
    );
  });

  it('names the action, and tells apart the crops with the same name', () => {
    renderPanel();

    const buttons = within(group('Maceta').getByRole('list')).getAllByRole(
      'button'
    );
    expect(buttons[0]).toHaveAccessibleName('Seleccionar Albahaca (1 de 2)');
    expect(buttons[1]).toHaveAccessibleName('Seleccionar Tomate');
    expect(buttons[2]).toHaveAccessibleName('Seleccionar Albahaca (2 de 2)');
  });

  it('presses the marked crops and toggles one on click', async () => {
    const user = userEvent.setup();
    const { props } = renderPanel({ selectedIds: new Set(['c1']) });
    const marked = group('Bancal 1').getByRole('button');
    const unmarked = group('Maceta').getByRole('button', {
      name: 'Seleccionar Tomate'
    });

    expect(marked).toHaveAttribute('aria-pressed', 'true');
    expect(unmarked).toHaveAttribute('aria-pressed', 'false');
    await user.click(unmarked);

    expect(props.onToggle).toHaveBeenCalledExactlyOnceWith('bed-2', ['c3']);
  });

  it('toggles every crop of a bed that has several', async () => {
    const user = userEvent.setup();
    const { props } = renderPanel({ selectedIds: new Set(['c2']) });
    const all = screen.getByRole('button', { name: EVERY_CROP });
    expect(all).toHaveTextContent(/^Todos$/);
    expect(all).toHaveAccessibleName(
      'Seleccionar todos los cultivos sin sitio de Maceta'
    );
    expect(all).toHaveAttribute('aria-pressed', 'false');

    await user.click(all);

    expect(props.onToggle).toHaveBeenCalledExactlyOnceWith('bed-2', [
      'c2',
      'c3',
      'c4'
    ]);
  });

  it('presses the button of the bed when all its crops are marked', () => {
    renderPanel({ selectedIds: new Set(['c2', 'c3', 'c4']) });

    expect(screen.getByRole('button', { name: EVERY_CROP })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
  });

  it('tells how to place the marked crops of each bed', () => {
    renderPanel({ showsHint: true, selectedIds: new Set(['c1', 'c2', 'c3']) });

    expect(
      group('Bancal 1').getByText('Traza en Bancal 1 para colocar 1 cultivo')
    ).toHaveAttribute('aria-live', 'polite');
    expect(
      group('Maceta').getByText('Traza en Maceta para colocar 2 cultivos')
    ).toBeInTheDocument();
    expect(screen.queryByText(CHOOSE)).toBeNull();
  });

  it('asks to mark crops only in the beds without marks', () => {
    renderPanel({ showsHint: true, selectedIds: new Set(['c1']) });

    expect(group('Maceta').getByText(CHOOSE)).toBeInTheDocument();
    expect(group('Bancal 1').queryByText(CHOOSE)).toBeNull();
  });

  it('asks to mark crops while no stroke can place them', () => {
    renderPanel({ showsHint: false, selectedIds: new Set(['c1']) });

    expect(group('Bancal 1').getByText(CHOOSE)).toBeInTheDocument();
  });

  it('renders nothing without unplaced crops', () => {
    const { container } = renderPanel({
      groups: [{ bedId: 'bed-1', bedName: 'Bancal 1', crops: [] }]
    });

    expect(container).toBeEmptyDOMElement();
  });
});
