import '../../../../src/i18n/messages/beds';
import type { ExportLocationPdfParams } from '../../../../src/services/pdf/bedPdfPayloadBuilder';
import { renderBedSheet } from '../../../../src/services/pdf/renderers/renderBedSheet';
import { getPageSize } from '../../../../src/services/pdf/utils/pdfGeometry';
import { buildCircleShape } from '../../../fixtures/beds/buildBedShape';
import {
  buildBedPdfExportOptions as buildOptions,
  buildBedSheetData,
  buildResolvedBed,
  PDF_DAY
} from '../../../fixtures/pdf/buildBedPdfExport';
import { buildCropPlacementItem } from '../../../fixtures/plantInstances/buildPlantInstance';
import { createPdfDocMock, textStrings } from '../pdfDocMock';

function renderSheet(params: Partial<ExportLocationPdfParams> = {}) {
  const options = params.options ?? buildOptions();
  const sheet = buildBedSheetData({ ...params, options });
  const mock = createPdfDocMock();
  renderBedSheet(mock.doc, sheet, options, PDF_DAY);
  return { mock, sheet, texts: textStrings(mock) };
}

function cropsInBed(
  ...crops: readonly Parameters<typeof buildCropPlacementItem>[0][]
): ExportLocationPdfParams['cropsByBed'] {
  return new Map([
    [
      'bed-1',
      crops.map((crop, index) =>
        buildCropPlacementItem({ id: `crop-${index}`, ...crop })
      )
    ]
  ]);
}

describe('renderBedSheet', () => {
  it('heads the page with the bed, the garden, the day and the data of the bed', () => {
    const { texts } = renderSheet({
      placedBeds: [buildResolvedBed({ bedType: 'raised_bed' })],
      bedDepths: new Map([['bed-1', 30]])
    });

    expect(texts).toEqual(
      expect.arrayContaining([
        'Bancal Sur',
        'Huerto Norte · 2 de enero de 2027',
        '400 × 200 cm',
        '8,00 m²',
        'Profundidad',
        '30 cm',
        'Elevado'
      ])
    );
  });

  it('leaves out the data that is not known', () => {
    const { texts } = renderSheet({ effectiveNorthAngle: null });

    expect(texts).not.toContain('Profundidad');
    expect(texts).not.toContain('Tipo');
    expect(texts).not.toContain('Entorno');
    expect(texts).not.toContain('Orientación');
  });

  it.each([
    { rotation: 0, north: 0, direction: 'Este-oeste' },
    { rotation: 90, north: 0, direction: 'Norte-sur' },
    { rotation: 0, north: 45, direction: 'Nordeste-suroeste' },
    { rotation: 0, north: 315, direction: 'Noroeste-sureste' }
  ])(
    'says $direction for a long side turned $rotation with north at $north',
    ({ rotation, north, direction }) => {
      const { texts } = renderSheet({
        placedBeds: [buildResolvedBed({ rotation })],
        effectiveNorthAngle: north
      });

      expect(texts).toContain(direction);
    }
  );

  it('gives no direction to a square or round bed', () => {
    const square = renderSheet({
      placedBeds: [buildResolvedBed({ width: 100, height: 100 })]
    });
    const round = renderSheet({
      placedBeds: [
        buildResolvedBed({
          width: 100,
          height: 100,
          shape: buildCircleShape()
        })
      ]
    });

    expect(square.texts).not.toContain('Orientación');
    expect(round.texts).not.toContain('Orientación');
    expect(round.texts).toContain('Ø 100 cm');
  });

  it('draws at a round scale that a ruler can read on paper', () => {
    const { mock, texts } = renderSheet({
      placedBeds: [buildResolvedBed({ width: 300, height: 120 })]
    });

    const [, , widthMm, heightMm] = mock.callsOf('rect')[0].args.map(Number);
    expect(texts).toContain(
      'Escala 1:20. Imprime al 100 % para medir con una regla.'
    );
    expect(widthMm).toBeCloseTo(150, 6);
    expect(heightMm).toBeCloseTo(60, 6);
  });

  it('turns the page when the drawing gets larger and keeps it upright on a tie', () => {
    const wide = renderSheet({
      placedBeds: [buildResolvedBed({ width: 1000, height: 120 })]
    });
    const small = renderSheet({
      placedBeds: [buildResolvedBed({ width: 54, height: 28 })],
      cropsByBed: cropsInBed({ position: { x: 10, y: 10 } })
    });

    expect(wide.sheet.orientation).toBe('landscape');
    expect(small.sheet.orientation).toBe('portrait');
  });

  it('draws a round bed as a circle and clips the plants to it', () => {
    const { mock } = renderSheet({
      placedBeds: [
        buildResolvedBed({
          width: 100,
          height: 100,
          shape: buildCircleShape()
        })
      ],
      cropsByBed: cropsInBed({ position: { x: 10, y: 50 } }),
      options: buildOptions({ showCompass: false })
    });

    expect(mock.callsOf('rect')).toHaveLength(0);
    const methods = mock.calls.map(({ method }) => method);
    const clipAt = methods.indexOf('clip');
    expect(mock.calls[clipAt - 1]).toMatchObject({ method: 'circle' });
    expect(methods.indexOf('restoreGraphicsState')).toBeGreaterThan(clipAt);
  });

  it('marks planned plants with a dashed circle and finished ones with a cross', () => {
    const { mock, texts } = renderSheet({
      cropsByBed: cropsInBed(
        { position: { x: 60, y: 60 } },
        { position: { x: 160, y: 60 }, enteredAt: '2027-05-01' },
        { position: { x: 260, y: 60 }, growthStatus: 'dead' }
      ),
      options: buildOptions({ gridLayers: [], showCompass: false })
    });

    const badges = mock
      .callsOf('circle')
      .filter(({ args }) => args[3] === 'FD');
    const spaces = mock.callsOf('circle').filter(({ args }) => args[3] === 'S');
    expect(badges).toHaveLength(6);
    expect(spaces).toHaveLength(3);
    expect(texts).toEqual(
      expect.arrayContaining([
        'Plantada',
        'Prevista, aún sin plantar',
        'Muerta o cosechada, sin retirar'
      ])
    );
  });

  it('explains only the states that the bed has', () => {
    const { texts } = renderSheet({
      cropsByBed: cropsInBed({ growthStatus: 'harvested' })
    });

    expect(texts).toContain('Muerta o cosechada, sin retirar');
    expect(texts).not.toContain('Plantada');
    expect(texts).not.toContain('Prevista, aún sin plantar');
  });

  it('draws all the numbers of a sheet at the same size', () => {
    const { mock } = renderSheet({
      cropsByBed: cropsInBed(
        { position: { x: 20, y: 20 } },
        { position: { x: 26, y: 20 } },
        { position: { x: 300, y: 150 } }
      ),
      options: buildOptions({ showCompass: false })
    });

    const radii = mock
      .callsOf('circle')
      .filter(({ args }) => args[3] === 'FD')
      .slice(0, 3)
      .map(({ args }) => args[2]);
    expect(new Set(radii).size).toBe(1);
  });

  it('draws only the table when the drawing is not wanted', () => {
    const { mock, texts } = renderSheet({
      cropsByBed: cropsInBed({}),
      options: buildOptions({ includeBedSheets: false, showCompass: false })
    });

    expect(mock.callsOf('circle')).toHaveLength(0);
    expect(mock.callsOf('rect')).toHaveLength(0);
    expect(texts).toContain('Tomate');
  });

  it('draws only the plan when the table is not wanted', () => {
    const { texts } = renderSheet({
      cropsByBed: cropsInBed({}),
      options: buildOptions({ includePlantList: false })
    });

    expect(texts).not.toContain('Tomate');
    expect(texts).toContain('1');
  });

  it.each([true, false])(
    'prints an empty bed as a blank template when the table is wanted: %s',
    (includePlantList) => {
      const { mock, texts } = renderSheet({
        options: buildOptions({ includePlantList })
      });

      expect(texts).toContain(
        'Sin cultivos sembrados (plantilla de campo en blanco)'
      );
      expect(texts).toContain('Malla: línea continua cada 30 cm.');
      expect(mock.callsOf('rect').length).toBeGreaterThan(0);
    }
  );

  it('leaves out measures, north and grids on request', () => {
    const { texts } = renderSheet({
      options: buildOptions({
        showDimensions: false,
        showCompass: false,
        gridLayers: []
      })
    });

    expect(texts).not.toContain('400 cm');
    expect(texts).not.toContain('N');
    expect(texts.some((text) => text.startsWith('Malla'))).toBe(false);
  });

  it('annotates the bed azimuth next to the compass rose', () => {
    const { texts } = renderSheet({
      placedBeds: [buildResolvedBed({ rotation: 90 })],
      effectiveNorthAngle: 30
    });

    expect(texts).toContain('120°');
  });

  it.each([
    { width: 54, height: 28 },
    { width: 120, height: 2000 },
    { width: 3000, height: 90 },
    { width: 300, height: 120 }
  ])(
    'keeps the drawing of a $width by $height bed between title and margins',
    ({ width, height }) => {
      const { mock, sheet } = renderSheet({
        placedBeds: [buildResolvedBed({ width, height })],
        cropsByBed: cropsInBed({ position: { x: 10, y: 10 } })
      });

      const page = getPageSize(sheet.orientation);
      const [left, top, widthMm, heightMm] = mock
        .callsOf('rect')[0]
        .args.map(Number);
      const tableTop = mock
        .callsOf('text')
        .find(({ args }) => args[0] === 'Plantas')?.args[2];
      expect(left).toBeGreaterThanOrEqual(12);
      expect(top).toBeGreaterThan(36);
      expect(left + widthMm).toBeLessThanOrEqual(page.widthMm - 12);
      expect(Number(tableTop)).toBeGreaterThan(top + heightMm);
      expect(Number(tableTop)).toBeLessThan(page.heightMm - 12);
      expect(mock.callsOf('addPage')).toHaveLength(0);
    }
  );

  it('draws finished plants below the living ones and ignores shared spots for the size', () => {
    const { mock } = renderSheet({
      cropsByBed: cropsInBed(
        { position: { x: 100, y: 100 }, plantId: 'new' },
        {
          position: { x: 100, y: 100 },
          plantId: 'old',
          growthStatus: 'dead'
        }
      ),
      options: buildOptions({ showCompass: false })
    });

    const badges = mock
      .callsOf('circle')
      .filter(({ args }) => args[3] === 'FD');
    const numbers = textStrings(mock).filter((text) => /^[12]$/.test(text));
    expect(numbers.slice(0, 2)).toEqual(['2', '1']);
    expect(badges[0].args[2]).toBe(2.4);
  });

  it.each([
    { kind: 'rectangular', shape: { kind: 'rectangle' } },
    { kind: 'round', shape: buildCircleShape() }
  ])('keeps the numbers of a $kind bed inside its contour', ({ shape }) => {
    const { mock } = renderSheet({
      placedBeds: [buildResolvedBed({ width: 200, height: 200, shape })],
      cropsByBed: cropsInBed(
        { position: { x: 1, y: 100 } },
        { position: { x: 100, y: 199 }, growthStatus: 'dead' }
      ),
      options: buildOptions({ showCompass: false, showDimensions: false })
    });

    const methods = mock.calls.map(({ method }) => method);
    const contour = mock.calls[methods.indexOf('clip') - 1].args.map(Number);
    const isRound = shape.kind === 'circle';
    const left = isRound ? contour[0] - contour[2] : contour[0];
    const bottom = isRound ? contour[1] + contour[2] : contour[1] + contour[3];
    const [dead, living] = mock
      .callsOf('circle')
      .filter(({ args }) => args[3] === 'FD')
      .map(({ args }) => args.map(Number));
    expect(living[0] - living[2]).toBeGreaterThanOrEqual(left - 1e-6);
    expect(dead[1] + dead[2]).toBeLessThan(bottom);
  });

  it('writes the seeds of each hole in a seedbed with holes three centimetres apart', () => {
    const { texts } = renderSheet({
      placedBeds: [
        buildResolvedBed({ width: 34, height: 20, bedType: 'seedbed' })
      ],
      cropsByBed: cropsInBed(
        { position: { x: 5, y: 5 }, holeId: 'h1' },
        { position: { x: 5, y: 5 }, holeId: 'h1' },
        { position: { x: 5, y: 8 }, holeId: 'h2' }
      )
    });

    expect(texts).toContain('×2');
    expect(texts.some((text) => text.startsWith('Cada círculo'))).toBe(false);
  });

  it('says that holes may hold several seeds when their counts do not fit', () => {
    const { texts } = renderSheet({
      placedBeds: [
        buildResolvedBed({ width: 200, height: 100, bedType: 'seedbed' })
      ],
      cropsByBed: cropsInBed(
        { position: { x: 5, y: 5 }, holeId: 'h1' },
        { position: { x: 5, y: 5 }, holeId: 'h1' },
        { position: { x: 5, y: 8 }, holeId: 'h2' }
      )
    });

    expect(texts).not.toContain('×2');
    expect(texts).toContain(
      'Cada círculo es un golpe y puede llevar varias semillas. La tabla las cuenta todas.'
    );
  });
});
