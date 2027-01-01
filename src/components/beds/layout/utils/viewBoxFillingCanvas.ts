export interface CanvasSize {
  readonly width: number;
  readonly height: number;
}

export function viewBoxFillingCanvas(
  viewBox: string,
  size: CanvasSize
): string {
  const [x, y, width, height] = viewBox.split(/\s+/).map(Number);
  const scale = Math.min(size.width / width, size.height / height);
  if (!Number.isFinite(scale) || scale <= 0) return viewBox;
  const visibleWidth = size.width / scale;
  const visibleHeight = size.height / scale;
  return [
    x - (visibleWidth - width) / 2,
    y - (visibleHeight - height) / 2,
    visibleWidth,
    visibleHeight
  ].join(' ');
}
