import { vi } from 'vitest';

const POINTER_CAPTURE_METHODS = [
  'setPointerCapture',
  'hasPointerCapture',
  'releasePointerCapture'
] as const;

export function stubPointerCapture(): void {
  for (const method of POINTER_CAPTURE_METHODS) {
    Object.defineProperty(Element.prototype, method, {
      configurable: true,
      value: vi.fn(() => false)
    });
  }
}

export function restorePointerCapture(): void {
  for (const method of POINTER_CAPTURE_METHODS) {
    Reflect.deleteProperty(Element.prototype, method);
  }
}
