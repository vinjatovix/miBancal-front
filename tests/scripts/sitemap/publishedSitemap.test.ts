import { describe, expect, it, vi } from 'vitest';

import { readPublishedSitemap } from '../../../scripts/sitemap/publishedSitemap';
import {
  PUBLISHED_SITEMAP,
  PUBLISHED_SITEMAP_URL
} from '../../test-utils/publishedSitemap';

function readFrom(response: Response | Promise<Response>) {
  const fetch = vi.fn<typeof globalThis.fetch>(() => Promise.resolve(response));
  return { fetch, reading: readPublishedSitemap({ fetch }) };
}

describe('readPublishedSitemap', () => {
  it('returns the published sitemap unchanged without following redirects', async () => {
    const { fetch, reading } = readFrom(new Response(PUBLISHED_SITEMAP));

    await expect(reading).resolves.toBe(PUBLISHED_SITEMAP);
    expect(fetch).toHaveBeenCalledExactlyOnceWith(
      PUBLISHED_SITEMAP_URL,
      expect.objectContaining({ redirect: 'manual' })
    );
  });

  it.each([301, 404, 503])('rejects a %i', async (status) => {
    const { reading } = readFrom(new Response(PUBLISHED_SITEMAP, { status }));

    await expect(reading).rejects.toThrow(
      `${PUBLISHED_SITEMAP_URL} answered ${status}`
    );
  });

  it('rejects a network failure', async () => {
    const { reading } = readFrom(Promise.reject(new TypeError('fetch failed')));

    await expect(reading).rejects.toThrow('network failure (fetch failed)');
  });

  it.each([
    ['no XML declaration', PUBLISHED_SITEMAP.replace(/^<\?xml[^>]*\?>\n/, '')],
    ['an incomplete urlset', PUBLISHED_SITEMAP.replace('</urlset>', '')],
    ['the page of the app', '<!doctype html><div id="root"></div>']
  ])('rejects a sitemap with %s', async (_case, body) => {
    const { reading } = readFrom(new Response(body));

    await expect(reading).rejects.toThrow('it is not a complete sitemap');
  });

  it.each([
    ['plants', '/plants/'],
    ['families', '/families/'],
    ['anomalies', '/anomalies/'],
    ['garden inputs', '/garden-inputs/']
  ])('rejects a sitemap without %s', async (name, prefix) => {
    const { reading } = readFrom(
      new Response(PUBLISHED_SITEMAP.replace(prefix, '/legal/'))
    );

    await expect(reading).rejects.toThrow(`it has no ${name}`);
  });
});
