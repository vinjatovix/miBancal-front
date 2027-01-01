import { afterEach, describe, expect, it, vi } from 'vitest';

import { isApplePlatform } from '../../../src/shared/utils/applePlatform';
import { stubUserAgent } from '../../test-utils/stubUserAgent';

afterEach(() => {
  vi.restoreAllMocks();
});

describe('isApplePlatform', () => {
  it.each(['mac', 'iPhone', 'iPad'] as const)('recognises %s', (system) => {
    stubUserAgent(system);

    expect(isApplePlatform()).toBe(true);
  });

  it.each(['windows', 'linux', 'android'] as const)(
    'leaves out %s',
    (system) => {
      stubUserAgent(system);

      expect(isApplePlatform()).toBe(false);
    }
  );
});
