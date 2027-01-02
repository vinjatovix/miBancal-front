import {
  gridLegendText,
  renderBedGrid
} from '../../../../src/services/pdf/renderers/renderBedGrid';
import { PDF_GRID } from '../../../../src/services/pdf/utils/pdfTheme';
import type { ScaledBox } from '../../../../src/services/pdf/utils/pdfGeometry';
import type { PdfGridLayer } from '../../../../src/types/Export/BedPdfExport';
import {
  buildCircleShape,
  buildRectangleShape
} from '../../../fixtures/beds/buildBedShape';
import { createPdfDocMock, textStrings } from '../pdfDocMock';

function buildBox(): ScaledBox {
  return {
    offsetXMm: 0,
    offsetYMm: 0,
    widthMm: 400,
    heightMm: 200,
    scale: 1
  };
}

const BED = { shape: buildRectangleShape(), width: 400, height: 200 };

describe('renderBedGrid', () => {
  it('draws interior subdivision lines of a single layer without the perimeter', () => {
    const mock = createPdfDocMock();

    renderBedGrid(mock.doc, buildBox(), BED, [{ key: 'sfg', stepCm: 100 }]);

    expect(mock.callsOf('line')).toHaveLength(4);
  });

  it('draws a line grid for every active layer at its own step', () => {
    const mock = createPdfDocMock();
    const layers: PdfGridLayer[] = [
      { key: 'sfg', stepCm: 100 },
      { key: 'fine', stepCm: 50 }
    ];

    renderBedGrid(mock.doc, buildBox(), BED, layers);

    const sfgLines = 3 + 1;
    const fineLines = 7 + 3;
    expect(mock.callsOf('line')).toHaveLength(sfgLines + fineLines);
    expect(
      mock
        .callsOf('setDrawColor')
        .some((call) => call.args.map(Number).join(',') === PDF_GRID.join(','))
    ).toBe(true);
  });

  it('draws the coarsest layer solid and finer layers dashed', () => {
    const mock = createPdfDocMock();
    const layers: PdfGridLayer[] = [
      { key: 'fine', stepCm: 50 },
      { key: 'sfg', stepCm: 100 }
    ];

    renderBedGrid(mock.doc, buildBox(), BED, layers);

    const dashPatterns = mock
      .callsOf('setLineDashPattern')
      .map((c) => c.args[0]);
    expect(dashPatterns[0]).toEqual([]);
    expect(dashPatterns[1]).toEqual([2, 1]);
    expect(dashPatterns[dashPatterns.length - 1]).toEqual([]);
  });

  it('renders nothing when no layer is active', () => {
    const mock = createPdfDocMock();

    renderBedGrid(mock.doc, buildBox(), BED, []);

    expect(mock.callsOf('line')).toHaveLength(0);
  });

  it('ignores layers with a non-positive step', () => {
    const mock = createPdfDocMock();

    renderBedGrid(mock.doc, buildBox(), BED, [{ key: 'sfg', stepCm: 0 }]);

    expect(mock.callsOf('line')).toHaveLength(0);
  });

  it('leaves out a grid whose lines would be closer than one millimetre and says so', () => {
    const mock = createPdfDocMock();
    const layers: PdfGridLayer[] = [
      { key: 'sfg', stepCm: 30 },
      { key: 'fine', stepCm: 5 }
    ];
    const box = { ...buildBox(), widthMm: 40, heightMm: 20, scale: 0.1 };

    renderBedGrid(mock.doc, box, BED, layers);

    expect(mock.callsOf('line')).toHaveLength(13 + 6);
    expect(gridLegendText(layers, box.scale)).toBe(
      'Malla: línea continua cada 30 cm. A esta escala no cabe la malla de 5 cm.'
    );
  });

  it('writes the centimetres of the widest grid along two edges', () => {
    const mock = createPdfDocMock();

    renderBedGrid(mock.doc, buildBox(), BED, [
      { key: 'fine', stepCm: 50 },
      { key: 'sfg', stepCm: 100 }
    ]);

    expect(textStrings(mock)).toEqual(['0', '100', '200', '300', '100']);
  });

  it('keeps every line inside a round bed', () => {
    const mock = createPdfDocMock();
    const box = { ...buildBox(), widthMm: 100, heightMm: 100 };

    renderBedGrid(
      mock.doc,
      box,
      { shape: buildCircleShape(), width: 100, height: 100 },
      [{ key: 'sfg', stepCm: 30 }]
    );

    const ends = mock.callsOf('line').flatMap(({ args }) => {
      const [x1, y1, x2, y2] = args.map(Number);
      return [Math.hypot(x1 - 50, y1 - 50), Math.hypot(x2 - 50, y2 - 50)];
    });
    expect(ends).toHaveLength(12);
    for (const distance of ends) expect(distance).toBeCloseTo(50, 6);
  });
});
