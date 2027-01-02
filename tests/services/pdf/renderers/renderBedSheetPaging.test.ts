import '../../../../src/i18n/messages/beds';
import { renderBedSheet } from '../../../../src/services/pdf/renderers/renderBedSheet';
import {
  buildBedPdfExportOptions,
  buildBedSheetData,
  PDF_DAY
} from '../../../fixtures/pdf/buildBedPdfExport';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';
import { createPdfDocMock, textStrings } from '../pdfDocMock';

function renderManyPlants(includeBedSheets: boolean) {
  const options = buildBedPdfExportOptions({ includeBedSheets });
  const crops = Array.from({ length: 80 }, (_, index) =>
    buildCropPlacementItem({
      id: `crop-${index}`,
      plantId: `plant-${index}`,
      commonName: `Cultivo ${index}`
    })
  );
  const mock = createPdfDocMock();
  renderBedSheet(
    mock.doc,
    buildBedSheetData({ options, cropsByBed: new Map([['bed-1', crops]]) }),
    options,
    PDF_DAY
  );
  return mock;
}

describe('bed sheet with more plants than one page holds', () => {
  it.each([true, false])(
    'lists every plant once across its pages when the drawing is shown: %s',
    (includeBedSheets) => {
      const mock = renderManyPlants(includeBedSheets);

      const names = textStrings(mock).filter((text) =>
        text.startsWith('Cultivo ')
      );
      expect(names).toHaveLength(80);
      expect(new Set(names).size).toBe(80);
      expect(mock.callsOf('addPage').length).toBeGreaterThanOrEqual(2);
    }
  );

  it('repeats the title and the table header on every page', () => {
    const mock = renderManyPlants(true);

    const pages = 1 + mock.callsOf('addPage').length;
    const texts = textStrings(mock);
    expect(texts.filter((text) => text === 'Bancal Sur')).toHaveLength(pages);
    expect(texts.filter((text) => text === 'Separación')).toHaveLength(pages);
  });
});
