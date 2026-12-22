import { vi } from 'vitest';

class IdentityDOMPoint {
  readonly x: number;
  readonly y: number;

  constructor(x = 0, y = 0) {
    this.x = x;
    this.y = y;
  }

  matrixTransform(): { x: number; y: number } {
    return { x: this.x, y: this.y };
  }
}

export function stubIdentityCanvasGeometry(): void {
  vi.stubGlobal('DOMPoint', IdentityDOMPoint);
  Object.defineProperty(SVGElement.prototype, 'getScreenCTM', {
    configurable: true,
    value: () => ({ inverse: () => ({}) })
  });
}

export function restoreCanvasGeometry(): void {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(SVGElement.prototype, 'getScreenCTM');
}
