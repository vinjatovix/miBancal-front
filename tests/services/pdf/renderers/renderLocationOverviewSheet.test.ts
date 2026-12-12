import { renderLocationOverviewSheet } from '../../../../src/services/pdf/renderers/renderLocationOverviewSheet';
import type { LocationOverviewPdfData } from '../../../../src/types/Export/BedPdfExport';
import { buildBedPdfExportOptions as buildOptions } from '../../../fixtures/pdf/buildBedPdfExport';
import {
  buildCircleShape,
  buildUnknownShape
} from '../../../fixtures/beds/buildBedShape';
import { createPdfDocMock, textStrings } from '../pdfDocMock';
import '../../../../src/i18n/messages/beds';

function buildData(
  overrides: Partial<LocationOverviewPdfData> = {}
): LocationOverviewPdfData {
  return {
    locationId: 'loc-1',
    locationName: 'Huerto Norte',
    beds: [
      {
        id: 'bed-1',
        name: 'Bancal Sur',
        widthCm: 400,
        heightCm: 200,
        shape: { kind: 'rectangle' },
        position: { x: 0, y: 0 },
        rotation: 0
      },
      {
        id: 'bed-2',
        name: 'Bancal Este',
        widthCm: 100,
        heightCm: 100,
        shape: { kind: 'rectangle' },
        position: { x: 500, y: 100 },
        rotation: 0
      }
    ],
    northAngle: 0,
    orientation: 'landscape',
    bounds: { minX: 0, minY: 0, maxX: 600, maxY: 200 },
    ...overrides
  };
}

describe('renderLocationOverviewSheet', () => {
  it('draws the overview title and location metadata', () => {
    const mock = createPdfDocMock();

    renderLocationOverviewSheet(mock.doc, buildData(), buildOptions());

    const texts = textStrings(mock);
    expect(texts).toContain('Plano general de la ubicación');
    expect(texts).toContain('Ubicación: Huerto Norte');
  });

  it('draws every placed bed with its name', () => {
    const mock = createPdfDocMock();

    renderLocationOverviewSheet(mock.doc, buildData(), buildOptions());

    const texts = textStrings(mock);
    expect(texts).toContain('Bancal Sur');
    expect(texts).toContain('Bancal Este');
    expect(mock.callsOf('line').length).toBeGreaterThanOrEqual(8);
  });

  it('omits the compass when the option is disabled', () => {
    const mock = createPdfDocMock();

    renderLocationOverviewSheet(
      mock.doc,
      buildData(),
      buildOptions({ showCompass: false })
    );

    expect(mock.callsOf('circle')).toHaveLength(0);
  });

  it('draws a round bed as a circle centred on its square', () => {
    const squareBed = {
      id: 'bed-square',
      name: 'Bancal Cuadrado',
      widthCm: 60,
      heightCm: 60,
      shape: { kind: 'rectangle' },
      position: { x: 100, y: 50 },
      rotation: 0
    };
    const bounds = { minX: 100, minY: 50, maxX: 160, maxY: 110 };
    const square = createPdfDocMock();
    renderLocationOverviewSheet(
      square.doc,
      buildData({ beds: [squareBed], bounds }),
      buildOptions({ showCompass: false })
    );
    const [left, top] = square.callsOf('line')[0].args as number[];
    const [, , right, bottom] = square.callsOf('line')[1].args as number[];

    const mock = createPdfDocMock();
    renderLocationOverviewSheet(
      mock.doc,
      buildData({
        beds: [
          {
            ...squareBed,
            id: 'bed-round',
            name: 'Bancal Redondo',
            shape: buildCircleShape(),
            rotation: 30
          }
        ],
        bounds
      }),
      buildOptions({ showCompass: false })
    );

    expect(mock.callsOf('line')).toHaveLength(0);
    expect(mock.callsOf('circle')).toHaveLength(1);
    const [cx, cy, radius] = mock.callsOf('circle')[0].args as number[];
    expect(cx).toBeCloseTo((left + right) / 2, 9);
    expect(cy).toBeCloseTo((top + bottom) / 2, 9);
    expect(radius).toBeCloseTo((right - left) / 2, 9);
    const label = mock
      .callsOf('text')
      .find((call) => call.args[0] === 'Bancal Redondo');
    expect(label?.args[1]).toBeCloseTo(cx, 9);
    expect(label?.args[2]).toBeCloseTo(cy, 9);
  });

  it('draws an unknown shape with the four sides of its rectangle', () => {
    const mock = createPdfDocMock();
    const unknown = {
      id: 'bed-unknown',
      name: 'Bancal Raro',
      widthCm: 100,
      heightCm: 50,
      shape: buildUnknownShape(),
      position: { x: 0, y: 0 },
      rotation: 0
    };

    renderLocationOverviewSheet(
      mock.doc,
      buildData({
        beds: [unknown],
        bounds: { minX: 0, minY: 0, maxX: 100, maxY: 50 }
      }),
      buildOptions({ showCompass: false })
    );

    expect(mock.callsOf('circle')).toHaveLength(0);
    expect(mock.callsOf('line')).toHaveLength(4);
  });
});
