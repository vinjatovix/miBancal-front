import { layoutCanvas } from './layoutCursorPreviewPage';

export function planTransform(): string {
  return (
    layoutCanvas()
      .querySelector('g[transform*="scale("]')
      ?.getAttribute('transform') ?? ''
  );
}
