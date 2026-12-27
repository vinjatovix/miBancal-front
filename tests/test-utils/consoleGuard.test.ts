import { afterEach, describe, expect, it, vi } from 'vitest';

import { assertNoConsoleNoise } from './consoleGuard';

describe('console guard', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(['error', 'warn'] as const)(
    'fails a test that writes an unexpected console.%s',
    (level) => {
      console[level]('Affected query key: %s', 'beds');

      expect(() => assertNoConsoleNoise()).toThrow(
        `console.${level}: Affected query key: beds`
      );
    }
  );

  it('reports each message only once', () => {
    console.error('first');

    expect(() => assertNoConsoleNoise()).toThrow('first');
    expect(() => assertNoConsoleNoise()).not.toThrow();
  });

  it('still fails when a spy lets the message through', () => {
    vi.spyOn(console, 'error');
    console.error('watched');

    expect(() => assertNoConsoleNoise()).toThrow('watched');
  });

  it('accepts a message that the test replaces on purpose', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    console.error('expected');

    expect(() => assertNoConsoleNoise()).not.toThrow();
  });
});
