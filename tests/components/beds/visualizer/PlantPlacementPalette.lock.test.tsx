import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import PlantPlacementPalette, {
  type PlantPlacementPaletteProps
} from '../../../../src/components/beds/visualizer/PlantPlacementPalette';
import '../../../../src/i18n/messages/beds';
import { getPlantList } from '../../../../src/services/plants.service';
import { buildPlantListItem } from '../../../fixtures/plants/buildPlantListItem';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

vi.mock('../../../../src/services/plants.service', () => ({
  getPlantList: vi.fn()
}));

const plant = buildPlantListItem();
const dataTransfer = { setData: vi.fn(), effectAllowed: '' };

async function openCard(overrides: Partial<PlantPlacementPaletteProps> = {}) {
  const props = {
    isOpen: true,
    onSelectPlant: vi.fn(),
    onDragPlant: vi.fn(),
    onDragEnd: vi.fn(),
    ...overrides
  };
  const user = userEvent.setup();
  renderWithProviders(<PlantPlacementPalette {...props} />);
  await user.click(screen.getByRole('button', { name: 'Mis favoritas' }));
  const card = await screen.findByRole('button', {
    name: `Sembrar ${plant.identity.name.primary}`
  });
  return { user, card, props };
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getPlantList).mockResolvedValue({
    data: [plant],
    pagination: { page: 1, limit: 50, totalPages: 1, totalItems: 1 }
  });
});

describe('PlantPlacementPalette lock', () => {
  it('blocks its cards and their drag when disabled', async () => {
    const { user, card, props } = await openCard({ disabled: true });

    await user.click(card);

    expect(card).toBeDisabled();
    expect(card).toHaveAttribute('draggable', 'false');
    expect(props.onSelectPlant).not.toHaveBeenCalled();
  });

  it('reports the end of a drag', async () => {
    const { card, props } = await openCard();

    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.dragEnd(card);

    expect(props.onDragEnd).toHaveBeenCalledOnce();
  });

  it('lets its cards be pressed and dragged by default', async () => {
    const { user, card, props } = await openCard();

    await user.click(card);
    fireEvent.dragStart(card, { dataTransfer });

    expect(card).toHaveAttribute('draggable', 'true');
    expect(props.onSelectPlant).toHaveBeenCalledExactlyOnceWith(plant);
    expect(props.onDragPlant).toHaveBeenCalledExactlyOnceWith(plant);
  });
});
