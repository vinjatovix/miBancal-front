import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { AnomalyPicker } from '../../../../../src/pages/plants/components/PlantForm/AnomalyPicker';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../../../fixtures/anomalies/buildAnomalySummary';

const CATALOG = [
  buildAnomalySummary({ scientificName: 'Plasmopara viticola' }),
  buildAnomalySummary({ slug: 'oidio', name: 'Oídio' }),
  buildAnomalySummary({
    slug: 'pulgon-verde',
    name: 'Pulgón verde',
    category: 'pest'
  }),
  buildRetiredAnomalySummary({ slug: 'roya', name: 'Roya' })
];

type CatalogProp = React.ComponentProps<typeof AnomalyPicker>['catalog'];

function catalogResult(overrides: Partial<CatalogProp> = {}): CatalogProp {
  return {
    data: CATALOG,
    isPending: false,
    isError: false,
    refetch: vi.fn(),
    ...overrides
  };
}

function renderPicker(
  props: Partial<React.ComponentProps<typeof AnomalyPicker>> = {}
) {
  const onAdd = vi.fn();
  render(
    <AnomalyPicker
      catalog={catalogResult()}
      selectedSlugs={[]}
      isAtMax={false}
      onAdd={onAdd}
      {...props}
    />
  );
  return { onAdd, input: screen.getByRole('combobox') };
}

describe('AnomalyPicker', () => {
  it('renders a combobox with an accessible name', () => {
    renderPicker();

    expect(
      screen.getByRole('combobox', {
        name: 'Buscar plaga, enfermedad o desorden'
      })
    ).toBeInTheDocument();
  });

  it.each(['MILDIU', 'míldiu', 'plasmopara'])(
    'finds the anomaly typing %s',
    async (query) => {
      const { input } = renderPicker();

      await userEvent.type(input, query);

      expect(
        screen.getByRole('option', { name: 'Mildiu · Enfermedad' })
      ).toBeInTheDocument();
    }
  );

  it('offers only active anomalies that are not chosen yet', async () => {
    const { input } = renderPicker({ selectedSlugs: ['mildiu'] });

    await userEvent.type(input, 'i');

    const options = screen.getAllByRole('option').map((o) => o.textContent);
    expect(options).toEqual(['Oídio · Enfermedad']);
  });

  it('highlights the first option with the down arrow', async () => {
    const { input } = renderPicker();
    await userEvent.type(input, 'i');

    await userEvent.keyboard('{ArrowDown}');

    expect(input).toHaveAttribute(
      'aria-activedescendant',
      screen.getByRole('option', { name: 'Mildiu · Enfermedad' }).id
    );
  });

  it('picks the highlighted option with Enter and clears the field', async () => {
    const { input, onAdd } = renderPicker();
    await userEvent.type(input, 'i');
    await userEvent.keyboard('{ArrowDown}');

    await userEvent.keyboard('{Enter}');

    expect(onAdd).toHaveBeenCalledWith('mildiu');
    expect(input).toHaveValue('');
  });

  it('closes the listbox with Escape', async () => {
    const { input } = renderPicker();
    await userEvent.type(input, 'mil');

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveAttribute('aria-expanded', 'false');
  });

  it('closes the listbox when clicking outside the picker', async () => {
    const { input } = renderPicker();
    await userEvent.type(input, 'mil');

    await userEvent.click(document.body);

    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it.each([
    ['i', '2 resultados'],
    ['zzz', 'Sin resultados']
  ])('announces the results for %s', async (query, announcement) => {
    const { input } = renderPicker();

    await userEvent.type(input, query);

    expect(screen.getByText(announcement)).toBeInTheDocument();
  });

  it('refetches the catalog from the retry button', async () => {
    const refetch = vi.fn();
    renderPicker({
      catalog: catalogResult({ data: undefined, isError: true, refetch })
    });

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));

    expect(refetch).toHaveBeenCalledTimes(1);
  });

  it('shows the loading state inside the selector', () => {
    renderPicker({
      catalog: catalogResult({ data: undefined, isPending: true })
    });

    expect(
      screen.getByText('Cargando plagas y enfermedades...')
    ).toBeInTheDocument();
  });

  it('shows the load error inside the selector', () => {
    renderPicker({
      catalog: catalogResult({
        data: undefined,
        isError: true
      })
    });

    expect(
      screen.getByText('No se ha podido cargar el catálogo de anomalías.')
    ).toBeInTheDocument();
  });

  it('disables the field at the maximum', () => {
    const { input } = renderPicker({ isAtMax: true });

    expect(input).toBeDisabled();
    expect(
      screen.getByText('Has llegado al máximo de 200')
    ).toBeInTheDocument();
  });
});
