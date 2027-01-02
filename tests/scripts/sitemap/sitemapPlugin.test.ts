import { cp, mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  sitemapPlugin,
  type SitemapPluginOptions
} from '../../../scripts/sitemap/sitemapPlugin';
import { PUBLISHED_SITEMAP } from '../../test-utils/publishedSitemap';
import {
  catalogPage,
  stubCatalogSource
} from '../../test-utils/stubCatalogSource';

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

  describe('link previews', () => {
    let dir: string;

    beforeEach(async () => {
      dir = await mkdtemp(join(tmpdir(), 'link-previews-'));
      await cp('index.html', join(dir, 'index.html'));
    });

    afterEach(() => rm(dir, { recursive: true }));

    async function writeWith(options: Partial<SitemapPluginOptions>) {
      const request = pluginOptions(options);
      const plugin = sitemapPlugin(request);
      await plugin.generateBundle.call({ emitFile: vi.fn() });
      await plugin.writeBundle({ dir });
      return request;
    }

    const withNamedFamily = () =>
      stubCatalogSource({
        '/api/v1/families': () =>
          catalogPage([
            { id: 'family-1', slug: 'Liliáceas', name: 'liliáceas' }
          ])
      });

    it('writes the page that the link of a record shows', async () => {
      const { log } = await writeWith(withNamedFamily());

      await expect(
        readFile(join(dir, 'previews/families/Liliáceas.html'), 'utf8')
      ).resolves.toContain('<title>Liliáceas · MiBancal</title>');
      expect(log).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('link previews: 1')
      );
    });

    it('writes none outside production', async () => {
      await writeWith({ ...withNamedFamily(), siteEnv: undefined });

      await expect(readdir(dir)).resolves.toEqual(['index.html']);
    });
  });

  it('only runs in the build', () => {
    expect(sitemapPlugin(pluginOptions()).apply).toBe('build');
  });
});
