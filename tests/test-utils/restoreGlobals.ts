import { cleanup } from '@testing-library/react';
import { vi } from 'vitest';

export function unmountAndRestoreGlobals(): void {
  cleanup();
  vi.unstubAllGlobals();
}
