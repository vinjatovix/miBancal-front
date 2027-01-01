import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import PlantHero from '../../../../../src/pages/plants/PlantDetail/components/PlantHero';
import { capitalizeFirstLetter } from '../../../../../src/shared/utils/capitalizeFirstLetter';
import { buildFamilySummary } from '../../../../fixtures/families/buildFamilySummary';
import {
  buildPlant,
  buildPlantWithFamily
} from '../../../../fixtures/plants/buildPlant';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';
import {
  removeShareAndClipboard,
  stubNativeShare
} from '../../../../test-utils/stubShareAndClipboard';

vi.mock('../../../../../src/services/bookmarks.service', () => ({
  getBookmarkedPlantIds: vi.fn(() => Promise.resolve(new Set()))
}));

describe('PlantHero: linked family', () => {
  it('renders family name as a link pointing to the family slug', () => {
    const family = buildFamilySummary({
      id: '5a2380c4-1546-4511-a77b-ec9d3ebcb7cf',
      name: 'Solanáceas',
      slug: 'solanaceae'
    });
    const plant = buildPlantWithFamily(family);

    renderWithProviders(<PlantHero plant={plant} />);

    const familyLink = screen.getByRole('link', { name: 'Solanáceas' });
    expect(familyLink).toHaveAttribute('href', '/families/solanaceae');
  });

  it('encodes the family slug in the link', () => {
    const plant = buildPlantWithFamily(
      buildFamilySummary({ name: 'Liliáceas', slug: 'liliáceas' })
    );

    renderWithProviders(<PlantHero plant={plant} />);

    expect(screen.getByRole('link', { name: 'Liliáceas' })).toHaveAttribute(
      'href',
      '/families/lili%C3%A1ceas'
    );
  });

  it('does not expose the raw family id in the link or text', () => {
    const familyId = '5a2380c4-1546-4511-a77b-ec9d3ebcb7cf';
    const family = buildFamilySummary({
      id: familyId,
      name: 'Solanáceas',
      slug: 'solanaceae'
    });
    const plant = buildPlantWithFamily(family);

    renderWithProviders(<PlantHero plant={plant} />);

    const link = screen.getByRole('link', { name: 'Solanáceas' });
    expect(link).not.toHaveAttribute('href', expect.stringContaining(familyId));
    expect(
      screen.queryByText(new RegExp(familyId, 'i'))
    ).not.toBeInTheDocument();
  });
});

describe('PlantHero: unavailable and missing family', () => {
  it.each([
    [
      'renders unavailable badge text',
      () =>
        expect(screen.getByText('Familia no disponible')).toBeInTheDocument()
    ],
    [
      'does not render a link',
      () => expect(screen.queryByRole('link')).not.toBeInTheDocument()
    ],
    [
      'does not render a family link',
      () =>
        expect(
          screen.queryByRole('link', { name: /Familia/i })
        ).not.toBeInTheDocument()
    ],
    [
      'does not expose the raw family id',
      () =>
        expect(
          screen.queryByText(/5a2380c4-1546-4511-a77b-ec9d3ebcb7cf/i)
        ).not.toBeInTheDocument()
    ]
  ])('%s when family is unavailable', (_, assertFn) => {
    const plant = buildPlantWithFamily('5a2380c4-1546-4511-a77b-ec9d3ebcb7cf');

    renderWithProviders(<PlantHero plant={plant} />);

    assertFn();
  });

  it('renders no family badge when family is missing', () => {
    const basePlant = buildPlantWithFamily(
      '5a2380c4-1546-4511-a77b-ec9d3ebcb7cf'
    );
    const plant = {
      ...basePlant,
      identity: {
        ...basePlant.identity,
        family: undefined as unknown as string
      }
    };

    renderWithProviders(<PlantHero plant={plant} />);

    expect(screen.queryByText('Familia no disponible')).not.toBeInTheDocument();
  });
});

describe('PlantHero: scientific name', () => {
  it('styles only the scientific name value, not its label', () => {
    const plant = buildPlant();

    renderWithProviders(<PlantHero plant={plant} />);

    expect(
      screen.getByText(capitalizeFirstLetter(plant.identity.scientificName!))
    ).toHaveClass('scientific-name');
    expect(
      screen.getByText('Nombre científico', { exact: false })
    ).not.toHaveClass('scientific-name');
  });
});

describe('PlantHero: image', () => {
  it('renders the primary image sent by the API', () => {
    const plant = buildPlant({
      image: { url: 'https://example.org/plants/primary.jpg' }
    });

    renderWithProviders(<PlantHero plant={plant} />);

    expect(
      screen.getByRole('img', { name: plant.identity.name.primary })
    ).toHaveAttribute('src', 'https://example.org/plants/primary.jpg');
  });
});

describe('PlantHero: figcaption with title and source', () => {
  it('renders figcaption with both title and source when both present', () => {
    const plant = buildPlant({
      image: {
        url: 'https://example.org/plants/primary.jpg',
        title: 'Seedling stage',
        source: 'Wikimedia Commons'
      }
    });

    renderWithProviders(<PlantHero plant={plant} />);

    const figcaption = screen.getByText('Seedling stage');
    expect(figcaption).toBeInTheDocument();
    expect(figcaption).toHaveClass('plant-hero__caption-title');
    expect(screen.getByText(/Fuente: Wikimedia Commons/)).toBeInTheDocument();
  });
});

describe('PlantHero: figcaption with title only', () => {
  it('renders figcaption with title only when source is missing', () => {
    const plant = buildPlant({
      image: {
        url: 'https://example.org/plants/primary.jpg',
        title: 'Leaf detail'
      }
    });

    renderWithProviders(<PlantHero plant={plant} />);

    expect(
      screen.getByText('Leaf detail', {
        selector: '.plant-hero__caption-title'
      })
    ).toBeInTheDocument();
    expect(screen.queryByText(/Fuente:/)).not.toBeInTheDocument();
  });
});

describe('PlantHero: no figcaption', () => {
  it('does not render figcaption when title and source are both missing', () => {
    const plant = buildPlant({
      image: {
        url: 'https://example.org/plants/primary.jpg'
      }
    });

    renderWithProviders(<PlantHero plant={plant} />);

    const figure = screen.getByRole('figure');
    expect(figure).toBeInTheDocument();
    const figcaption = figure.querySelector('figcaption');
    expect(figcaption).not.toBeInTheDocument();
  });
});

describe('PlantHero: share', () => {
  afterEach(removeShareAndClipboard);

  it('can be shared without a session', async () => {
    const user = userEvent.setup();
    const share = stubNativeShare();
    const plant = buildPlant({ status: 'ACTIVE' });
    renderWithProviders(<PlantHero plant={plant} />);

    await user.click(screen.getByRole('button', { name: 'Compartir Perejil' }));

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({
        text: 'Perejil en MiBancal',
        url: `https://www.mibancal.app/plants/${plant.slug}`
      })
    );
  });

  it('cannot be shared once deleted', () => {
    renderWithProviders(
      <PlantHero plant={buildPlant({ status: 'DELETED' })} />
    );

    expect(
      screen.queryByRole('button', { name: /Compartir/ })
    ).not.toBeInTheDocument();
  });
});
