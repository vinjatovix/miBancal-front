import { describe, expect, it } from 'vitest';

import {
  devSitePasswordPlugin,
  type DevSitePasswordSettings
} from '../../scripts/devSitePasswordPlugin';

function startBuild(settings: Partial<DevSitePasswordSettings>) {
  devSitePasswordPlugin({
    siteEnv: undefined,
    railwayEnvironment: 'dev',
    user: 'someone',
    passwordHash: 'some-hash',
    ...settings
  }).buildStart();
}

describe('devSitePasswordPlugin', () => {
  it.each([
    [{ user: undefined }, 'Missing: DEV_USER.'],
    [{ passwordHash: '' }, 'Missing: DEV_PASSWORD_HASH.'],
    [
      { user: '', passwordHash: undefined },
      'Missing: DEV_USER, DEV_PASSWORD_HASH.'
    ],
    [{ siteEnv: 'Production', user: undefined }, 'Missing: DEV_USER.']
  ])('stops a deployed build with %j', (settings, message) => {
    expect(() => startBuild(settings)).toThrow(message);
  });

  it('accepts a deployed build with both variables', () => {
    expect(() => startBuild({})).not.toThrow();
  });

  it.each([
    ['production', { siteEnv: 'production' }],
    ['a build outside Railway', { railwayEnvironment: undefined }]
  ])('does not ask %s for the variables', (_, settings) => {
    expect(() =>
      startBuild({ user: undefined, passwordHash: undefined, ...settings })
    ).not.toThrow();
  });
});
