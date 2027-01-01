import type { ResolvedGreenhouse } from './layoutTypes';

export function greenhouseTransform({
  position,
  rotation
}: Pick<ResolvedGreenhouse, 'position' | 'rotation'>): string {
  return `translate(${position.x} ${position.y}) rotate(${rotation})`;
}
