import type { ResolvedGreenhouse } from '../../../components/beds/layout/utils/layoutTypes';
import type { GreenhouseSummary } from '../../../types/Greenhouse/Greenhouse';
import type { LocationLayoutResponse } from '../../../types/Location/LocationLayout';
import { findLayoutViolations } from './layoutRules';

export interface GreenhouseSize {
  readonly width: number;
  readonly height: number;
}

export type ResizeViolation =
  | { readonly kind: 'wallCrossing'; readonly bedName: string }
  | { readonly kind: 'overlap'; readonly greenhouseName: string };

function placedGreenhouse(
  greenhouse: GreenhouseSummary
): ResolvedGreenhouse | null {
  const { id, name, width, height, position, rotation } = greenhouse;
  return position ? { id, name, width, height, position, rotation } : null;
}

function nameIn(
  items: readonly { readonly id: string; readonly name: string }[],
  id: string
): string {
  return items.find((item) => item.id === id)?.name ?? id;
}

export function resizeViolation(
  greenhouse: GreenhouseSummary,
  size: GreenhouseSize,
  layout: LocationLayoutResponse
): ResizeViolation | null {
  const placed = placedGreenhouse(greenhouse);
  const resized =
    size.width !== greenhouse.width || size.height !== greenhouse.height;
  if (!placed || !resized) return null;
  const candidate = { ...placed, ...size };
  const others = layout.greenhouses
    .filter((item) => item.id !== greenhouse.id)
    .flatMap((item) => placedGreenhouse(item) ?? []);
  const violations = findLayoutViolations({
    beds: layout.placedBeds,
    greenhouses: [candidate, ...others]
  });
  const crossing = violations.wallCrossings.find(
    (item) => item.greenhouseId === candidate.id
  );
  if (crossing) {
    return {
      kind: 'wallCrossing',
      bedName: nameIn(layout.placedBeds, crossing.bedId)
    };
  }
  const overlap = violations.greenhouseOverlaps.find((pair) =>
    pair.includes(candidate.id)
  );
  if (!overlap) return null;
  const otherId = overlap[0] === candidate.id ? overlap[1] : overlap[0];
  return { kind: 'overlap', greenhouseName: nameIn(others, otherId) };
}
