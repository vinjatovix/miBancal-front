import { describe, expect, it } from 'vitest';

import { bedFootprint } from '../../../../src/shared/utils/bedShape/bedShapeGeometry';
import { greenhouseToPlacement } from '../../../../src/shared/utils/greenhouse/greenhousePlacement';

const GREENHOUSE = {
  id: 'gh-1',
  name: 'Invernadero norte',
  width: 600,
  height: 300,
  position: { x: 100, y: 50 },
  rotation: 90
};

describe('greenhouseToPlacement', () => {
  it('turns a resolved greenhouse into a rectangle placement', () => {
    expect(greenhouseToPlacement(GREENHOUSE)).toEqual({
      shape: { kind: 'rectangle' },
      width: 600,
      height: 300,
      position: { x: 100, y: 50 },
      rotation: 90
    });
  });

  it('rotates its footprint around the origin corner', () => {
    const footprint = bedFootprint(greenhouseToPlacement(GREENHOUSE));

    expect(footprint.type).toBe('polygon');
    const vertices = footprint.type === 'polygon' ? footprint.vertices : [];
    expect(vertices[0]).toEqual({ x: 100, y: 50 });
    expect(vertices[1]?.x).toBeCloseTo(100);
    expect(vertices[1]?.y).toBeCloseTo(650);
    expect(vertices[3]?.x).toBeCloseTo(-200);
    expect(vertices[3]?.y).toBeCloseTo(50);
  });
});
