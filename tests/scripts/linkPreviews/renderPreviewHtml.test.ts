import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import type { PagePreview } from '../../../scripts/linkPreviews/recordPreview';
import {
  previewFileName,
  renderPreviewHtml
} from '../../../scripts/linkPreviews/renderPreviewHtml';

const PAGE_HTML = readFileSync('index.html', 'utf8');

const TOMATO: PagePreview = {
  path: '/plants/tomate',
  name: 'Tomate',
  description: 'Siembra: marzo.',
  imageUrl: 'https://images.test/tomate.jpg'
};

function render(overrides: Partial<PagePreview> = {}) {
  const html = renderPreviewHtml(PAGE_HTML, { ...TOMATO, ...overrides });
  const page = new DOMParser().parseFromString(html, 'text/html');
  const meta = (key: string) =>
    [...page.querySelectorAll('meta')]
      .filter((tag) =>
        [tag.getAttribute('name'), tag.getAttribute('property')].includes(key)
      )
      .map((tag) => tag.getAttribute('content'));
  return { page, meta };
}

describe('renderPreviewHtml', () => {
  it('shows the name, the text, the photo and the address of the record', () => {
    const { page, meta } = render();

    expect(page.title).toBe('Tomate · MiBancal');
    expect(meta('og:title')).toEqual(['Tomate · MiBancal']);
    expect(meta('description')).toEqual(['Siembra: marzo.']);
    expect(meta('og:description')).toEqual(['Siembra: marzo.']);
    expect(meta('og:image')).toEqual(['https://images.test/tomate.jpg']);
    expect(meta('og:image:alt')).toEqual(['Tomate']);
    expect(meta('og:url')).toEqual(['https://www.mibancal.app/plants/tomate']);
  });

  it('does not give the size of the general image to the photo', () => {
    const { meta } = render();

    expect(meta('og:image:width')).toEqual([]);
    expect(meta('og:image:height')).toEqual([]);
  });

  it('keeps the general image and its size without a photo', () => {
    const { meta } = render({ imageUrl: undefined });

    expect(meta('og:image')).toEqual(['https://www.mibancal.app/og-image.png']);
    expect(meta('og:image:width')).toEqual(['1200']);
    expect(meta('og:image:alt')[0]).toContain('Logotipo de MiBancal');
  });

  it('keeps the general text without a description', () => {
    const { meta } = render({ description: ' ' });

    expect(meta('description')[0]).toContain('Catálogo de plantas de huerto');
    expect(meta('og:description')).toEqual(meta('description'));
  });

  it('shortens a long description', () => {
    const { meta } = render({ description: 'palabra '.repeat(60) });

    expect(meta('og:description')[0]).toMatch(/^palabra .*…$/);
    expect(meta('og:description')[0]?.length).toBeLessThanOrEqual(160);
  });

  it('writes the texts of the record as text and not as markup', () => {
    const name = `"><script>alert(1)</script> $& $1 'a' & b`;
    const { page, meta } = render({ name, description: name });

    expect(page.title).toBe(`${name} · MiBancal`);
    expect(meta('og:title')).toEqual([`${name} · MiBancal`]);
    expect(meta('og:description')).toEqual([name]);
    expect(page.querySelectorAll('script')).toHaveLength(2);
  });

  it('leaves the rest of the page as it is', () => {
    const { page } = render();
    const original = new DOMParser().parseFromString(PAGE_HTML, 'text/html');

    expect(page.body.innerHTML).toBe(original.body.innerHTML);
    expect(page.querySelector('link[rel="canonical"]')).toBeNull();
  });

  it('fails when the page has no tag to fill in', () => {
    expect(() => renderPreviewHtml('<html></html>', TOMATO)).toThrow(
      'Cannot generate the link previews'
    );
  });
});

describe('previewFileName', () => {
  it('names the file after the decoded address', () => {
    expect(previewFileName('/families/Lili%C3%A1ceas%20raras')).toBe(
      'previews/families/Liliáceas raras.html'
    );
  });
});
