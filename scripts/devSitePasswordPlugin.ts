import type { Plugin } from 'vite';

const PRODUCTION_SITE_ENV = 'production';

export interface DevSitePasswordSettings {
  readonly siteEnv: string | undefined;
  readonly railwayEnvironment: string | undefined;
  readonly user: string | undefined;
  readonly passwordHash: string | undefined;
}

export function devSitePasswordPlugin({
  siteEnv,
  railwayEnvironment,
  user,
  passwordHash
}: DevSitePasswordSettings) {
  return {
    name: 'dev-site-password',
    apply: 'build',
    buildStart() {
      if (!railwayEnvironment || siteEnv === PRODUCTION_SITE_ENV) return;
      const missing = [
        ...(user ? [] : ['DEV_USER']),
        ...(passwordHash ? [] : ['DEV_PASSWORD_HASH'])
      ];
      if (missing.length === 0) return;
      throw new Error(
        `The Railway environment "${railwayEnvironment}" is not production and needs a password. Missing: ${missing.join(', ')}. See docs/context.md 8.5.`
      );
    }
  } satisfies Plugin;
}
