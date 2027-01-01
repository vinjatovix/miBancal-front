import { vi } from 'vitest';

function defineOnNavigator(property: 'share' | 'clipboard', value: unknown) {
  Object.defineProperty(navigator, property, { value, configurable: true });
}

export function stubNativeShare() {
  const share = vi.fn<Navigator['share']>(() => Promise.resolve());
  defineOnNavigator('share', share);
  return share;
}

export function stubClipboard() {
  const writeText = vi.fn<Clipboard['writeText']>(() => Promise.resolve());
  defineOnNavigator('clipboard', { writeText });
  return writeText;
}

export function removeShareAndClipboard() {
  Reflect.deleteProperty(navigator, 'share');
  Reflect.deleteProperty(navigator, 'clipboard');
}
