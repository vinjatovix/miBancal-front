import { vi } from 'vitest';

import { USER_AGENTS } from '../fixtures/userAgents';

export function stubUserAgent(system: keyof typeof USER_AGENTS): void {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(USER_AGENTS[system]);
}
