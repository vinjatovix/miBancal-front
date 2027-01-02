import '../../../../src/i18n/messages/beds';
import { renderSpeciesTable } from '../../../../src/services/pdf/renderers/renderSpeciesTable';
import type { ContentArea } from '../../../../src/services/pdf/utils/pdfGeometry';
import { buildSpeciesSummary } from '../../../fixtures/pdf/buildBedPdfExport';
import { createPdfDocMock, textStrings } from '../pdfDocMock';

function buildArea(heightMm = 120): ContentArea {
  return { xMm: 12, yMm: 150, widthMm: 186, heightMm };
}

function buildRows(count: number) {
  return Array.from({ length: count }, (_, index) =>
    buildSpeciesSummary({
      key: String(index + 1),
      plantId: `plant-${index}`,
      commonName: `Cultivo ${index}`
    })
  );
}

describe('renderSpeciesTable', () => {
  it('lists each plant with its spacing, counts and the total', () => {
    const mock = createPdfDocMock();

    renderSpeciesTable(mock.doc, buildArea(), [
      buildSpeciesSummary({ counts: { planted: 4, planned: 3, toRemove: 0 } }),
      buildSpeciesSummary({
        key: '2',
        plantId: 'lettuce',
        commonName: 'Lechuga',
        spacingCm: 25,
        counts: { planted: 8, planned: 0, toRemove: 0 }
      })
    ]);

    const texts = textStrings(mock);
    expect(texts).toEqual(
      expect.arrayContaining(['Tomate', 'Lechuga', '50 cm', '25 cm', '4', '8'])
    );
    expect(texts.slice(texts.indexOf('Total'))).toEqual([
      'Total',
      '',
      '12',
      '3'
    ]);
  });

  it('shows only the columns that count some plant', () => {
    const mock = createPdfDocMock();

    renderSpeciesTable(mock.doc, buildArea(), [
      buildSpeciesSummary({ counts: { planted: 0, planned: 0, toRemove: 2 } })
    ]);

    const texts = textStrings(mock);
    expect(texts).toContain('Por retirar');
    expect(texts).not.toContain('Plantadas');
    expect(texts).not.toContain('Previstas');
  });

  it('writes the scientific name and the family below the plant', () => {
    const mock = createPdfDocMock();

    renderSpeciesTable(mock.doc, buildArea(), [buildSpeciesSummary()]);

    const texts = textStrings(mock);
    expect(texts).toContain('Solanum lycopersicum');
    expect(texts).toContain(' · Solanáceas');
  });

  it('writes the family alone when there is no scientific name', () => {
    const mock = createPdfDocMock();

    renderSpeciesTable(mock.doc, buildArea(), [
      buildSpeciesSummary({ scientificName: null })
    ]);

    expect(textStrings(mock)).toContain('Solanáceas');
  });

  it('shortens a name that does not fit its column', () => {
    const mock = createPdfDocMock();

    renderSpeciesTable(mock.doc, buildArea(), [
      buildSpeciesSummary({ commonName: 'Tomate '.repeat(40) })
    ]);

    expect(
      textStrings(mock).some(
        (text) => text.startsWith('Tomate Tomate') && text.endsWith('…')
      )
    ).toBe(true);
  });

  it('says that the bed is empty instead of drawing a table', () => {
    const mock = createPdfDocMock();

    const rest = renderSpeciesTable(mock.doc, buildArea(), []);

    expect(textStrings(mock)).toEqual([
      'Sin cultivos sembrados (plantilla de campo en blanco)'
    ]);
    expect(rest).toBeNull();
  });

  it('continues from the first row left out and totals only at the end', () => {
    const rows = buildRows(8);
    const first = createPdfDocMock();
    const second = createPdfDocMock();

    const rest = renderSpeciesTable(first.doc, buildArea(60), rows);
    expect(rest).toBe(5);
    const end = renderSpeciesTable(second.doc, buildArea(60), rows, 5);

    expect(end).toBeNull();
    expect(textStrings(first)).not.toContain('Total');
    expect(textStrings(first)).toContain('Cultivo 4');
    expect(textStrings(second)).not.toContain('Cultivo 4');
    expect(textStrings(second)).toEqual(
      expect.arrayContaining([
        'Planta',
        'Cultivo 5',
        'Cultivo 7',
        'Total',
        '32'
      ])
    );
  });

  it('draws nothing and asks for another page when not even one row fits', () => {
    const mock = createPdfDocMock();

    const rest = renderSpeciesTable(mock.doc, buildArea(15), buildRows(2));

    expect(rest).toBe(0);
    expect(textStrings(mock)).toEqual([]);
  });
});
