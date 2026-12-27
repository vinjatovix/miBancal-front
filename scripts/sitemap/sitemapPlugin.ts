import type { Plugin, Rolldown } from 'vite';

import {
  resolveSitemap,
  SITEMAP_SOURCES,
  type SitemapRequest
} from './resolveSitemap.ts';

const PRODUCTION_SITE_ENV = 'production';

export interface SitemapPluginOptions extends SitemapRequest {
  readonly siteEnv: string | undefined;
  readonly log: (message: string) => void;
  readonly warn: (message: string) => void;
}

type AssetEmitter = Pick<Rolldown.PluginContext, 'emitFile'>;

export function sitemapPlugin({
  siteEnv,
  log,
  warn,
  ...request
}: SitemapPluginOptions) {
  return {
    name: 'sitemap',
    apply: 'build',
    async generateBundle(this: AssetEmitter) {
      if (siteEnv !== PRODUCTION_SITE_ENV) return;
      const { source, xml, report } = await resolveSitemap(request);
      const notify = source === SITEMAP_SOURCES.published ? warn : log;
      notify(report);
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: xml
      });
    }
  } satisfies Plugin;
}
