import { buildPdfPayload } from '../../../src/services/pdf/bedPdfPayloadBuilder';
import type { CropPlacementItem } from '../../../src/types/PlantInstance/plantPlacementTypes';
import {
  buildBedPdfExportOptions as buildOptions,
  buildExportLocationPdfParams as buildParams,
  buildResolvedBed,
  buildResolvedGreenhouse,
  PDF_DAY
} from '../../fixtures/pdf/buildBedPdfExport';
import { buildCircleShape } from '../../fixtures/beds/buildBedShape';
import { buildCropPlacementItem } from '../../fixtures/plantInstances/buildPlantInstance';

describe('buildPdfPayload', () => {
  it('counts the greenhouses in the occupied area but not in the cultivated one', () => {
    const overview = buildPdfPayload(
      buildParams({ placedGreenhouses: [buildResolvedGreenhouse()] })
    ).locationOverview;

    expect(overview?.greenhouses.map(({ name }) => name)).toEqual([
      'Invernadero'
    ]);
    expect(overview?.measures).toMatchObject({
      widthCm: 800,
      heightCm: 250,
      cultivatedCm2: 80_000,
      occupiedCm2: 200_000
    });
  });

  it('draws the overview of a garden that only has greenhouses', () => {
    const overview = buildPdfPayload(
      buildParams({
        placedBeds: [],
        placedGreenhouses: [buildResolvedGreenhouse()]
      })
    ).locationOverview;

    expect(overview?.measures.cultivatedCm2).toBe(0);
  });

  it('has no overview when nothing is placed', () => {
    const payload = buildPdfPayload(buildParams({ placedBeds: [] }));

    expect(payload.locationOverview).toBeNull();
  });

  it('carries the depth and the type of the bed and leaves out what is unknown', () => {
    const [known, unknown] = buildPdfPayload(
      buildParams({
        placedBeds: [
          buildResolvedBed({ bedType: 'raised_bed' }),
          buildResolvedBed({ id: 'bed-2' })
        ],
        bedDepths: new Map([['bed-1', 35]]),
        options: buildOptions({ selectedBedIds: ['bed-1', 'bed-2'] })
      })
    ).bedSheets;

    expect(known).toMatchObject({ depthCm: 35, bedType: 'raised_bed' });
    expect(unknown).toMatchObject({
      depthCm: null,
      bedType: null,
      environment: null
    });
  });

  it('places in the greenhouse a bed drawn inside one', () => {
    const [sheet] = buildPdfPayload(
      buildParams({
        placedGreenhouses: [
          buildResolvedGreenhouse({
            width: 500,
            height: 300,
            position: { x: -10, y: -10 }
          })
        ]
      })
    ).bedSheets;

    expect(sheet.environment).toBe('greenhouse');
  });

  it('tells planted and planned plants apart by the day of the document', () => {
    const crops = [
      buildCropPlacementItem({ id: 'now', enteredAt: '2027-01-02' }),
      buildCropPlacementItem({ id: 'later', enteredAt: '2027-01-03' })
    ];

    const [sheet] = buildPdfPayload(
      buildParams({ cropsByBed: new Map([['bed-1', crops]]) }),
      PDF_DAY
    ).bedSheets;

    expect(sheet.speciesSummary[0].counts).toEqual({
      planted: 1,
      planned: 1,
      toRemove: 0
    });
  });

  it('derives filename, location name and generation date', () => {
    const date = new Date(2026, 10, 9);

    const payload = buildPdfPayload(buildParams(), date);

    expect(payload.filename).toBe('huerto-norte-2026-11-09.pdf');
    expect(payload.locationName).toBe('Huerto Norte');
    expect(payload.generationDate).toBe(date);
  });

  it('builds a location overview with union bounds and orientation', () => {
    const params = buildParams({
      placedBeds: [
        buildResolvedBed({ id: 'bed-1', position: { x: 0, y: 0 } }),
        buildResolvedBed({
          id: 'bed-2',
          position: { x: 500, y: 100 },
          width: 100,
          height: 100
        })
      ],
      options: buildOptions({ selectedBedIds: ['bed-1', 'bed-2'] })
    });

    const payload = buildPdfPayload(params);

    expect(payload.locationOverview).not.toBeNull();
    expect(payload.locationOverview?.beds).toHaveLength(2);
    expect(payload.locationOverview?.measures.bounds).toEqual({
      minX: 0,
      minY: 0,
      maxX: 600,
      maxY: 200
    });
  });

  it('keeps the shape of each bed and bounds a rotated round bed by its square', () => {
    const params = buildParams({
      placedBeds: [
        buildResolvedBed({
          id: 'bed-1',
          shape: buildCircleShape(),
          position: { x: 10, y: 20 },
          width: 60,
          height: 60,
          rotation: 45
        })
      ],
      options: buildOptions({ selectedBedIds: ['bed-1'] })
    });

    const overview = buildPdfPayload(params).locationOverview;

    expect(overview?.beds[0]?.shape).toEqual({ kind: 'circle' });
    expect(overview?.measures.bounds).toEqual({
      minX: 10,
      minY: 20,
      maxX: 70,
      maxY: 80
    });
  });

  it('omits the overview when the option is disabled', () => {
    const payload = buildPdfPayload(
      buildParams({ options: buildOptions({ includeLocationLayout: false }) })
    );

    expect(payload.locationOverview).toBeNull();
  });

  it('builds bed sheets only for selected beds with consolidated species', () => {
    const crops = [
      buildCropPlacementItem({ id: 'c1', bedId: 'bed-1', plantId: 'tomato' }),
      buildCropPlacementItem({ id: 'c2', bedId: 'bed-1', plantId: 'tomato' })
    ];
    const cropsByBed = new Map<string, readonly CropPlacementItem[]>([
      ['bed-1', crops],
      ['bed-2', []]
    ]);
    const params = buildParams({
      placedBeds: [
        buildResolvedBed({ id: 'bed-1' }),
        buildResolvedBed({ id: 'bed-2', name: 'Bancal Este' })
      ],
      cropsByBed,
      options: buildOptions({ selectedBedIds: ['bed-1'] })
    });

    const payload = buildPdfPayload(params);

    expect(payload.bedSheets).toHaveLength(1);
    expect(payload.bedSheets[0]).toMatchObject({
      bedId: 'bed-1',
      bedName: 'Bancal Sur',
      locationName: 'Huerto Norte',
      isEmpty: false
    });
    expect(payload.bedSheets[0].speciesSummary).toHaveLength(1);
    expect(payload.bedSheets[0].markers).toHaveLength(2);
  });

  it('flags a selected bed without crops as empty', () => {
    const params = buildParams({
      cropsByBed: new Map(),
      options: buildOptions({ selectedBedIds: ['bed-1'] })
    });

    const payload = buildPdfPayload(params);

    expect(payload.bedSheets[0].isEmpty).toBe(true);
    expect(payload.bedSheets[0].speciesSummary).toEqual([]);
  });

  it('produces no bed sheets when both bed sheets and plant list are disabled', () => {
    const payload = buildPdfPayload(
      buildParams({
        options: buildOptions({
          includeBedSheets: false,
          includePlantList: false
        })
      })
    );

    expect(payload.bedSheets).toEqual([]);
  });

  it('still builds bed sheets when only the plant list is requested', () => {
    const payload = buildPdfPayload(
      buildParams({
        options: buildOptions({
          includeBedSheets: false,
          includePlantList: true
        })
      })
    );

    expect(payload.bedSheets).toHaveLength(1);
  });

  it('offsets bed north angle by the bed rotation', () => {
    const params = buildParams({
      placedBeds: [buildResolvedBed({ rotation: 90 })],
      effectiveNorthAngle: 30
    });

    const payload = buildPdfPayload(params);

    expect(payload.bedSheets[0].northAngle).toBe(-60);
  });

  it('derives the bed azimuth as the net cardinal orientation of the bed', () => {
    const params = buildParams({
      placedBeds: [buildResolvedBed({ rotation: 90 })],
      effectiveNorthAngle: 30
    });

    const payload = buildPdfPayload(params);

    expect(payload.bedSheets[0].bedAzimuth).toBe(120);
  });

  it('leaves the bed azimuth null when the location has no north angle', () => {
    const params = buildParams({
      placedBeds: [buildResolvedBed({ rotation: 90 })],
      effectiveNorthAngle: null
    });

    const payload = buildPdfPayload(params);

    expect(payload.bedSheets[0].bedAzimuth).toBeNull();
    expect(payload.bedSheets[0].northAngle).toBeNull();
  });
});
