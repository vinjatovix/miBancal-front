import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  buildCopyBedRequest,
  runBedDuplication,
  type DuplicationRunInput
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/bedDuplicationRun';
import { copyBed, createBed } from '../../../../../src/services/beds.service';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { findCopyPlacements } from '../../../../../src/shared/utils/bedDuplication/findCopyPlacements';
import {
  buildCopiedBeds,
  buildDuplicationSource,
  copyIdAt
} from '../../../../fixtures/beds/bedDuplication';

vi.mock('../../../../../src/services/beds.service', () => ({
  copyBed: vi.fn(),
  createBed: vi.fn()
}));

const mockedCopyBed = vi.mocked(copyBed);
const mockedCreateBed = vi.mocked(createBed);

const FRAME = { width: 1500, height: 1000 };

function buildRunInput(
  overrides: Partial<DuplicationRunInput> = {}
): DuplicationRunInput {
  const source = buildDuplicationSource();
  return {
    source,
    request: { copies: 3, copyCrops: false },
    obstacles: [source],
    frame: FRAME,
    ...overrides
  };
}

function sequentialIds(): () => string {
  let index = 0;
  return () => copyIdAt(index++);
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedCopyBed.mockImplementation(async (_bedId, request) => ({
    beds: buildCopiedBeds(request.copies.map((copy) => copy.id)),
    etag: '"layout-2"'
  }));
});

describe('buildCopyBedRequest', () => {
  const placements = [
    { position: { x: 700, y: 500 }, rotation: 90, insideFrame: true },
    { position: { x: 900, y: 500 }, rotation: 90, insideFrame: false }
  ];

  it('sends one copy per placement, in order, with a new id and only its position', () => {
    const { request, copyIds } = buildCopyBedRequest(
      placements,
      { copyCrops: false },
      sequentialIds()
    );

    expect(request).toEqual({
      includeCrops: false,
      copies: [
        { id: copyIdAt(0), position: { x: 700, y: 500 } },
        { id: copyIdAt(1), position: { x: 900, y: 500 } }
      ]
    });
    expect(copyIds).toEqual([copyIdAt(0), copyIdAt(1)]);
  });

  it('includes the crops when they are requested', () => {
    const { request } = buildCopyBedRequest(
      placements,
      { copyCrops: true },
      sequentialIds()
    );

    expect(request.includeCrops).toBe(true);
    expect(request).not.toHaveProperty('sownHere');
  });

  it('confirms the copied sowings only together with the crops', () => {
    const [withCrops, withoutCrops] = [true, false].map(
      (copyCrops) =>
        buildCopyBedRequest(
          placements,
          { copyCrops, sownToday: true },
          sequentialIds()
        ).request
    );

    expect(withCrops).toMatchObject({ includeCrops: true, sownHere: true });
    expect(withoutCrops).not.toHaveProperty('sownHere');
  });
});

describe('runBedDuplication', () => {
  it('creates every copy in a single call at the positions of the placement search', async () => {
    const input = buildRunInput();
    const expectedPositions = findCopyPlacements({
      source: input.source,
      copies: 3,
      obstacles: input.obstacles,
      frame: input.frame
    }).map((placement) => placement.position);

    const outcome = await runBedDuplication(input);

    expect(mockedCopyBed).toHaveBeenCalledTimes(1);
    const [bedId, request] = mockedCopyBed.mock.calls[0]!;
    expect(bedId).toBe(input.source.id);
    expect(request.includeCrops).toBe(false);
    expect(request.copies.map((copy) => copy.position)).toEqual(
      expectedPositions
    );
    expect(outcome.copyIds).toEqual(request.copies.map((copy) => copy.id));
    expect(new Set(outcome.copyIds).size).toBe(3);
    expect(outcome.withCrops).toBe(false);
    expect(mockedCreateBed).not.toHaveBeenCalled();
  });

  it('asks the server to copy the crops when requested', async () => {
    const outcome = await runBedDuplication(
      buildRunInput({ request: { copies: 2, copyCrops: true } })
    );

    const [, request] = mockedCopyBed.mock.calls[0]!;
    expect(request.includeCrops).toBe(true);
    expect(request.copies).toHaveLength(2);
    expect(outcome.withCrops).toBe(true);
  });

  it('tells the server that the copied crops were sown today', async () => {
    await runBedDuplication(
      buildRunInput({
        request: { copies: 1, copyCrops: true, sownToday: true }
      })
    );

    expect(mockedCopyBed.mock.calls[0]![1].sownHere).toBe(true);
  });

  it('lets the failure of the copy call through', async () => {
    const failure = new ApiError('server', 500);
    mockedCopyBed.mockRejectedValueOnce(failure);

    await expect(runBedDuplication(buildRunInput())).rejects.toBe(failure);
    expect(mockedCopyBed).toHaveBeenCalledTimes(1);
  });
});

describe('runBedDuplication outside the frame and the view', () => {
  const cornerSource = buildDuplicationSource({ position: { x: 0, y: 0 } });
  const narrowFrame = { width: 560, height: 100 };

  it('counts the copies left outside a frame that only fits four', async () => {
    const outcome = await runBedDuplication(
      buildRunInput({
        source: cornerSource,
        obstacles: [cornerSource],
        frame: narrowFrame,
        request: { copies: 10, copyCrops: false }
      })
    );

    const [, request] = mockedCopyBed.mock.calls[0]!;
    expect(request.copies).toHaveLength(10);
    expect(outcome.outsideFrameCount).toBe(6);
    expect(outcome.needsFit).toBe(true);
  });

  it('needs no fit when every copy is inside the frame and the view', async () => {
    const outcome = await runBedDuplication(
      buildRunInput({ viewBox: '-100 -100 1700 1200' })
    );

    expect(outcome.outsideFrameCount).toBe(0);
    expect(outcome.needsFit).toBe(false);
  });

  it('needs a fit when a copy inside the frame is outside the view', async () => {
    const outcome = await runBedDuplication(
      buildRunInput({ viewBox: '400 400 210 210' })
    );

    expect(outcome.outsideFrameCount).toBe(0);
    expect(outcome.needsFit).toBe(true);
  });

  it('decides the fit from the frame alone without a view', async () => {
    const inside = await runBedDuplication(buildRunInput());
    const outside = await runBedDuplication(
      buildRunInput({
        source: cornerSource,
        obstacles: [cornerSource],
        frame: narrowFrame,
        request: { copies: 5, copyCrops: false }
      })
    );

    expect(inside.needsFit).toBe(false);
    expect(outside.needsFit).toBe(true);
  });
});
