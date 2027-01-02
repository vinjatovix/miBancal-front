import type { Plugin, Rolldown } from 'vite';

import type { PagePreview } from '../linkPreviews/recordPreview.ts';
import { writePreviews } from '../linkPreviews/writePreviews.ts';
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
  let previews: readonly PagePreview[] = [];
  return {
    name: 'sitemap',
    apply: 'build',
    async generateBundle(this: AssetEmitter) {
      if (siteEnv !== PRODUCTION_SITE_ENV) return;
      const sitemap = await resolveSitemap(request);
      const { source, xml, report } = sitemap;
      previews = sitemap.previews;
      const notify = source === SITEMAP_SOURCES.published ? warn : log;
      notify(`${report}\nlink previews: ${previews.length}`);
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: xml
      });
    },
    async writeBundle({ dir }: { readonly dir?: string }) {
      if (dir) await writePreviews(dir, previews);
    }
  } satisfies Plugin;
}
