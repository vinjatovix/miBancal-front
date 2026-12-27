import { describe, expect, it } from 'vitest';

import {
  buildBrushPreviewCrops,
  buildCursorPreviewCrops
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/layoutBrushPreview';
import type {
  BrushCandidatePosition,
  CursorPreview,
  GroupMovePreviewItem
} from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildPlant } from '../../../../fixtures/plants/buildPlant';

const BED_ID = 'bed-1';

function candidate(x: number, isValid: boolean): BrushCandidatePosition {
  return {
    position: { x, y: 10 },
    vitalRadius: 12,
    isValid,
    rowIndex: 0,
    itemIndex: x
  };
}

const candidates = [
  candidate(10, true),
  candidate(20, false),
  candidate(30, true)
];

describe('buildBrushPreviewCrops', () => {
  it.each([
    ['not drawing', { isDrawing: false, strokeBedId: BED_ID }],
    ['without a bed', { isDrawing: true, strokeBedId: null }]
  ])('returns null when %s', (_label, stroke) => {
    expect(
      buildBrushPreviewCrops({
        ...stroke,
        candidates,
        activePlant: buildPlant()
      })
    ).toBeNull();
  });

  it('returns null without an active plant', () => {
    expect(
      buildBrushPreviewCrops({
        isDrawing: true,
        strokeBedId: BED_ID,
        candidates,
        activePlant: null
      })
    ).toBeNull();
  });

  it('returns null without valid candidates', () => {
    expect(
      buildBrushPreviewCrops({
        isDrawing: true,
        strokeBedId: BED_ID,
        candidates: [candidate(20, false)],
        activePlant: buildPlant()
      })
    ).toBeNull();
  });

  it('builds a new crop for each valid candidate', () => {
    const plant = buildPlant();

    const preview = buildBrushPreviewCrops({
      isDrawing: true,
      strokeBedId: BED_ID,
      candidates,
      activePlant: plant
    });

    expect(preview?.bedId).toBe(BED_ID);
    expect(preview?.crops.map((crop) => crop.position.x)).toEqual([10, 30]);
    expect(preview?.crops[0]).toMatchObject({
      id: `brush-preview-${BED_ID}-0`,
      plantId: plant.id,
      commonName: plant.identity.name.primary,
      vitalRadius: 12,
      growthStatus: 'planted',
      isNew: true
    });
  });

  it.each([
    ['text', 'family-1'],
    ['object', { id: 'family-1', name: 'Solanáceas', slug: 'solanaceas' }]
  ])('reads the family id from a %s family', (_label, family) => {
    const plant = buildPlant();

    const preview = buildBrushPreviewCrops({
      isDrawing: true,
      strokeBedId: BED_ID,
      candidates,
      activePlant: { ...plant, identity: { ...plant.identity, family } }
    });

    expect(preview?.crops[0].familyId).toBe('family-1');
  });
});

function cursorItem(
  index: number,
  overrides: Partial<GroupMovePreviewItem> = {}
): GroupMovePreviewItem {
  return {
    id: `cursor-preview-${index}`,
    local: { x: 10 * (index + 1), y: 20 },
    vitalRadius: 12,
    commonName: 'Tomate',
    hasCollision: false,
    isOutOfBounds: false,
    ...overrides
  };
}

function cursorPreview(items: readonly GroupMovePreviewItem[]): CursorPreview {
  return { bedId: BED_ID, items };
}

describe('buildCursorPreviewCrops', () => {
  it('returns null without a preview', () => {
    expect(buildCursorPreviewCrops(null, buildPlant())).toBeNull();
  });

  it('returns null without an active plant', () => {
    expect(
      buildCursorPreviewCrops(cursorPreview([cursorItem(0)]), null)
    ).toBeNull();
  });

  it('returns null when no entry is free', () => {
    const preview = cursorPreview([
      cursorItem(0, { hasCollision: true }),
      cursorItem(1, { isOutOfBounds: true })
    ]);

    expect(buildCursorPreviewCrops(preview, buildPlant())).toBeNull();
  });

  it('turns only the free entries into provisional crops', () => {
    const plant = buildPlant();
    const preview = cursorPreview([
      cursorItem(0, { hasCollision: true }),
      cursorItem(1)
    ]);

    const crops = buildCursorPreviewCrops(preview, plant);

    expect(crops?.bedId).toBe(BED_ID);
    expect(crops?.crops).toHaveLength(1);
    expect(crops?.crops[0]).toMatchObject({
      id: `cursor-preview-${BED_ID}-1`,
      bedId: BED_ID,
      plantId: plant.id,
      position: { x: 20, y: 20 },
      vitalRadius: 12,
      growthStatus: 'planted',
      isNew: true
    });
  });
});
