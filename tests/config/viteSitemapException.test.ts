import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import packageJson from '../../package.json';
import viteConfig from '../../vite.config';
import {
  PUBLISHED_SITEMAP,
  PUBLISHED_SITEMAP_URL
} from '../test-utils/publishedSitemap';
import {
  CATALOG_API_URL,
  stubCatalogSource
} from '../test-utils/stubCatalogSource';

interface SitemapPlugin {
  readonly name: 'sitemap';
  readonly generateBundle: (this: {
    readonly emitFile: (file: unknown) => void;
  }) => Promise<void>;
}

function isSitemapPlugin(plugin: unknown): plugin is SitemapPlugin {
  return (
    typeof plugin === 'object' &&
    plugin !== null &&
    'name' in plugin &&
    plugin.name === 'sitemap'
  );
}

async function buildSitemap() {
  const { plugins = [] } = await viteConfig({
    command: 'build',
    mode: 'production'
  });
  const plugin = plugins.find(isSitemapPlugin);
  if (!plugin) throw new Error('The configuration has no sitemap plugin');
  const emitFile = vi.fn();
  await plugin.generateBundle.call({ emitFile });
  return emitFile;
}

const unavailable = () => new Response('', { status: 403 });

function stubUnavailableCatalog() {
  const { fetch } = stubCatalogSource({
    '/api/v1/plants': unavailable,
    '/api/v1/families': unavailable,
    '/api/v1/anomalies': unavailable,
    '/api/v1/garden-inputs': unavailable,
    '/sitemap.xml': () => new Response(PUBLISHED_SITEMAP)
  });
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

beforeEach(() => {
  vi.stubEnv('SITE_ENV', 'production');
  vi.stubEnv('VITE_API_URL', CATALOG_API_URL);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Vite configuration with the catalog unavailable', () => {
  it('keeps the published sitemap when the exception names the version of the app', async () => {
    vi.stubEnv('SITEMAP_KEEP_PUBLISHED_FOR', packageJson.version);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    stubUnavailableCatalog();

    const emitFile = await buildSitemap();

    expect(emitFile).toHaveBeenCalledExactlyOnceWith({
      type: 'asset',
      fileName: 'sitemap.xml',
      source: PUBLISHED_SITEMAP
    });
    expect(warn).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('sitemap.xml is not new')
    );
  });

  it.each(['', '0.0.0-other'])(
    'fails without reading the published sitemap when the exception is %j',
    async (exception) => {
      vi.stubEnv('SITEMAP_KEEP_PUBLISHED_FOR', exception);
      const fetch = stubUnavailableCatalog();

      await expect(buildSitemap()).rejects.toThrow(
        `SITEMAP_KEEP_PUBLISHED_FOR=${packageJson.version}`
      );
      expect(fetch.mock.calls.map(([url]) => url)).not.toContain(
        PUBLISHED_SITEMAP_URL
      );
    }
  );
});
