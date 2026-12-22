import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import UnplacedCropsPanel, {
  type UnplacedCropsPanelProps
} from '../../../../src/components/beds/layout/UnplacedCropsPanel';

function renderPanel(overrides: Partial<UnplacedCropsPanelProps> = {}) {
  const props: UnplacedCropsPanelProps = {
    groups: [
      {
        bedId: 'bed-1',
        bedName: 'Bancal 1',
        crops: [{ id: 'c1', plantName: 'Tomate', status: 'growing' }]
      },
      {
        bedId: 'bed-2',
        bedName: 'Maceta',
        crops: [{ id: 'c2', plantName: 'Albahaca', status: 'planted' }]
      }
    ],
    selectedIds: new Set(['c2']),
    onSelect: vi.fn(),
    onPlace: vi.fn(),
    ...overrides
  };
  const view = render(<UnplacedCropsPanel {...props} />);
  return { ...view, props };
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

  it('shows the plant and the status of each crop', () => {
    renderPanel();

    const group = within(screen.getByRole('group', { name: 'Bancal 1' }));
    expect(group.getByText('Tomate')).toBeInTheDocument();
    expect(group.getByText('Creciendo')).toBeInTheDocument();
  });

  it('marks the selected crops and selects on click', async () => {
    const user = userEvent.setup();
    const { props } = renderPanel();

    expect(
      screen.getByRole('button', { name: 'Seleccionar Albahaca' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Seleccionar Tomate' })
    ).toHaveAttribute('aria-pressed', 'false');
    await user.click(
      screen.getByRole('button', { name: 'Seleccionar Tomate' })
    );

    expect(props.onSelect).toHaveBeenCalledExactlyOnceWith('c1');
  });

  it('places a crop on click', async () => {
    const user = userEvent.setup();
    const { props } = renderPanel();

    await user.click(screen.getByRole('button', { name: 'Colocar Tomate' }));

    expect(props.onPlace).toHaveBeenCalledExactlyOnceWith('c1');
  });

  it('marks only the crop being placed as pressed', () => {
    renderPanel({ placingCropId: 'c2' });

    expect(
      screen.getByRole('button', { name: 'Colocar Albahaca' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(
      screen.getByRole('button', { name: 'Colocar Tomate' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it.each(['Colocar Tomate', 'Colocar Albahaca'])(
    'leaves %s released without a placement',
    (name) => {
      renderPanel();

      expect(screen.getByRole('button', { name })).toHaveAttribute(
        'aria-pressed',
        'false'
      );
    }
  );

  it('disables placing while another placement is running', () => {
    renderPanel({ placeDisabled: true });

    expect(
      screen.getByRole('button', { name: 'Colocar Tomate' })
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Seleccionar Tomate' })
    ).toBeEnabled();
  });

  it('renders nothing without unplaced crops', () => {
    const { container } = renderPanel({
      groups: [{ bedId: 'bed-1', bedName: 'Bancal 1', crops: [] }]
    });

    expect(container).toBeEmptyDOMElement();
  });
});
