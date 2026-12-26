import { describe, expect, it, vi } from 'vitest';

import {
  sitemapPlugin,
  type SitemapPluginOptions
} from '../../../scripts/sitemap/sitemapPlugin';
import { PUBLISHED_SITEMAP } from '../../test-utils/publishedSitemap';
import { stubCatalogSource } from '../../test-utils/stubCatalogSource';

function pluginOptions(options: Partial<SitemapPluginOptions> = {}) {
  return {
    ...stubCatalogSource(),
    siteEnv: 'production',
    version: '1.3.0',
    keepPublishedFor: undefined,
    log: vi.fn(),
    warn: vi.fn(),
    ...options
  };
}

async function buildWith(options: Partial<SitemapPluginOptions>) {
  const request = pluginOptions(options);
  const emitFile = vi.fn();
  await sitemapPlugin(request).generateBundle.call({ emitFile });
  return { emitFile, ...request };
}

describe('sitemapPlugin', () => {
  it.each([undefined, '', 'Production', 'development'])(
    'does nothing when SITE_ENV is %j',
    async (siteEnv) => {
      const { emitFile, fetch } = await buildWith({ siteEnv });

      expect(emitFile).not.toHaveBeenCalled();
      expect(fetch).not.toHaveBeenCalled();
    }
  );

  it('emits the sitemap in production', async () => {
    const { emitFile, log, warn } = await buildWith({});

    expect(emitFile).toHaveBeenCalledExactlyOnceWith({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: expect.stringContaining(
        '<loc>https://www.mibancal.app/plants/tomate</loc>'
      )
    });
    expect(log).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('sitemap.xml with 13 addresses')
    );
    expect(warn).not.toHaveBeenCalled();
  });

  it('emits the kept sitemap unchanged and warns that it is not new', async () => {
    const { fetch } = stubCatalogSource({
      '/api/v1/plants': () => new Response('', { status: 403 }),
      '/sitemap.xml': () => new Response(PUBLISHED_SITEMAP)
    });

    const { emitFile, log, warn } = await buildWith({
      fetch,
      keepPublishedFor: '1.3.0'
    });

    expect(emitFile).toHaveBeenCalledExactlyOnceWith({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: PUBLISHED_SITEMAP
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('sitemap.xml is not new')
    );
    expect(log).not.toHaveBeenCalled();
  });

  it('makes the build fail when the catalog fails', async () => {
    const { fetch } = stubCatalogSource({
      '/api/v1/plants': () => new Response('', { status: 403 })
    });

    await expect(buildWith({ fetch })).rejects.toThrow(
      '- plants: the catalog answered 403'
    );
  });

  it('only runs in the build', () => {
    expect(sitemapPlugin(pluginOptions()).apply).toBe('build');
  });
});
