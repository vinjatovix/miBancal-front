import '../../../../src/i18n/messages/beds';
import type { ExportLocationPdfParams } from '../../../../src/services/pdf/bedPdfPayloadBuilder';
import { renderLocationOverviewSheet } from '../../../../src/services/pdf/renderers/renderLocationOverviewSheet';
import {
  buildCircleShape,
  buildUnknownShape
} from '../../../fixtures/beds/buildBedShape';
import {
  buildBedPdfExportOptions as buildOptions,
  buildOverviewData,
  buildResolvedBed,
  buildResolvedGreenhouse,
  PDF_DAY
} from '../../../fixtures/pdf/buildBedPdfExport';
import { createPdfDocMock, textStrings } from '../pdfDocMock';

const BARE = buildOptions({ showCompass: false, showDimensions: false });

function renderOverview(
  params: Partial<ExportLocationPdfParams> = {},
  options = BARE
) {
  const mock = createPdfDocMock();
  const data = buildOverviewData({ ...params, options });
  renderLocationOverviewSheet(mock.doc, data, options, PDF_DAY);
  return { mock, data, texts: textStrings(mock) };
}

function buildPots(count: number) {
  return Array.from({ length: count }, (_, index) =>
    buildResolvedBed({
      id: `pot-${index}`,
      name: `Maceta de la terraza ${index + 1}`,
      width: 40,
      height: 40,
      position: { x: (index % 10) * 90, y: Math.floor(index / 10) * 90 }
    })
  );
}

describe('renderLocationOverviewSheet', () => {
  it('heads the page with the garden, the kind of sheet and the day', () => {
    const { texts } = renderOverview();

    expect(texts).toContain('Huerto Norte');
    expect(texts).toContain('Plano general · 2 de enero de 2027');
  });

  it('writes the name and the size of each bed', () => {
    const { texts } = renderOverview({
      placedBeds: [
        buildResolvedBed(),
        buildResolvedBed({
          id: 'bed-2',
          name: 'Redondo',
          width: 200,
          height: 200,
          shape: buildCircleShape(),
          position: { x: 500, y: 0 }
        })
      ]
    });

    expect(texts).toEqual(
      expect.arrayContaining([
        'Bancal Sur',
        '400 × 200 cm',
        'Redondo',
        'Ø 200 cm'
      ])
    );
    expect(texts).not.toContain('No caben en el dibujo');
  });

  it('turns the name of a narrow bed to keep it inside', () => {
    const { mock, texts } = renderOverview({
      placedBeds: [
        buildResolvedBed({ width: 80, height: 300 }),
        buildResolvedBed({
          id: 'bed-2',
          name: 'Este',
          position: { x: 400, y: 0 },
          width: 300,
          height: 300
        })
      ]
    });

    const name = mock
      .callsOf('text')
      .find(({ args }) => args[0] === 'Bancal Sur');
    expect(name?.args[3]).toEqual({ angle: 90 });
    expect(texts).not.toContain('No caben en el dibujo');
  });

  it('draws the greenhouses dashed, with name and size', () => {
    const { mock, texts } = renderOverview({
      placedGreenhouses: [buildResolvedGreenhouse()]
    });

    expect(texts).toContain('Invernadero');
    expect(texts).toContain('300 × 250 cm');
    expect(mock.callsOf('setLineDashPattern')[0].args[0]).not.toEqual([]);
    expect(mock.callsOf('line')).toHaveLength(8);
  });

  it('gives the overall size in metres and both areas', () => {
    const { texts } = renderOverview(
      { placedGreenhouses: [buildResolvedGreenhouse()] },
      buildOptions()
    );

    expect(texts).toEqual(
      expect.arrayContaining(['8,00 m', '2,50 m', '8,00 m²', '20,00 m²'])
    );
  });

  it('draws at a round scale with a bar of the stated length', () => {
    const { mock, data, texts } = renderOverview();

    const bar = mock.callsOf('rect')[0].args.map(Number);
    expect(texts).toContain(
      'Escala 1:20. Imprime al 100 % para medir con una regla.'
    );
    expect(texts).toContain('50 cm');
    expect(bar[2]).toBeCloseTo(25, 6);
    expect(data.orientation).toBe('landscape');
  });

  it('gives a letter to each bed whose name does not fit and lists them all', () => {
    const pots = buildPots(30);
    const { texts } = renderOverview({ placedBeds: pots });

    expect(texts.filter((text) => text === 'A')).toHaveLength(2);
    expect(texts.filter((text) => text === 'AD')).toHaveLength(2);
    for (const { name } of pots) {
      expect(texts.filter((text) => text === name)).toHaveLength(1);
    }
  });

  it('continues the list on other pages without losing any bed', () => {
    const pots = buildPots(120);
    const { mock, texts } = renderOverview({ placedBeds: pots });

    const listed = texts.filter((text) => text.startsWith('Maceta'));
    const pages = 1 + mock.callsOf('addPage').length;
    expect(listed).toHaveLength(120);
    expect(pages).toBeGreaterThan(1);
    expect(texts.filter((text) => text === 'Huerto Norte')).toHaveLength(pages);
  });

  it('shows the compass only on request', () => {
    const without = renderOverview();
    const withCompass = renderOverview(
      { effectiveNorthAngle: 30 },
      buildOptions({ showDimensions: false })
    );

    expect(without.mock.callsOf('circle')).toHaveLength(0);
    expect(withCompass.texts).toContain('30°');
  });

  it('draws a round bed as a circle with the scaled radius', () => {
    const { mock } = renderOverview({
      placedBeds: [
        buildResolvedBed({
          width: 100,
          height: 100,
          shape: buildCircleShape(),
          rotation: 30
        })
      ]
    });

    expect(mock.callsOf('line')).toHaveLength(0);
    expect(mock.callsOf('circle')).toHaveLength(1);
    expect(mock.callsOf('circle')[0].args[2]).toBeCloseTo(50, 6);
  });

  it('draws an unknown shape with the four sides of its rectangle', () => {
    const { mock } = renderOverview({
      placedBeds: [buildResolvedBed({ shape: buildUnknownShape() })]
    });

    expect(mock.callsOf('circle')).toHaveLength(0);
    expect(mock.callsOf('line')).toHaveLength(4);
  });
});
