import { t } from '../../src/i18n/core/t.ts';
import { toAbsoluteUrl } from '../../src/shared/seo/canonicalUrl.ts';
import { summarizeDescription } from '../../src/shared/seo/summarizeDescription.ts';
import { escapeXml } from '../../src/shared/seo/sitemapXml.ts';
import type { PagePreview } from './recordPreview.ts';

const PREVIEWS_FOLDER = 'previews';
const IMAGE_SIZE_TAGS = ['og:image:width', 'og:image:height'];
const TITLE = /<title>[^<]*<\/title>/;

function metaTag(key: string): RegExp {
  return new RegExp(
    String.raw`<meta\s+(name|property)="${key}"\s+content="[^"]*"\s*/?>`
  );
}

function wholeLine(tag: RegExp): RegExp {
  return new RegExp(String.raw`\s*${tag.source}`);
}

function replaceTag(
  html: string,
  tag: RegExp,
  replacement: (attribute: string) => string
): string {
  if (!tag.test(html))
    throw new Error(`Cannot generate the link previews: no ${tag} in the page`);
  return html.replace(tag, (_match, attribute: string) =>
    replacement(attribute)
  );
}

function withMeta(html: string, key: string, content: string): string {
  return replaceTag(
    html,
    metaTag(key),
    (attribute) =>
      `<meta ${attribute}="${key}" content="${escapeXml(content)}" />`
  );
}

function withImage(html: string, { name, imageUrl }: PagePreview): string {
  if (!imageUrl) return html;
  const withoutSize = IMAGE_SIZE_TAGS.reduce(
    (page, key) => replaceTag(page, wholeLine(metaTag(key)), () => ''),
    html
  );
  return withMeta(
    withMeta(withoutSize, 'og:image', imageUrl),
    'og:image:alt',
    name
  );
}

export function previewFileName(path: string): string {
  return `${PREVIEWS_FOLDER}${decodeURIComponent(path)}.html`;
}

export function renderPreviewHtml(
  pageHtml: string,
  preview: PagePreview
): string {
  const { path, name } = preview;
  const title = t('seo.record.title', { name });
  const description = summarizeDescription(preview.description);
  const url = `<meta property="og:url" content="${escapeXml(toAbsoluteUrl(path))}" />`;
  const withTitle = replaceTag(
    withImage(pageHtml, preview),
    TITLE,
    () => `<title>${escapeXml(title)}</title>\n    ${url}`
  );
  const withName = withMeta(withTitle, 'og:title', title);
  return description
    ? withMeta(
        withMeta(withName, 'description', description),
        'og:description',
        description
      )
    : withName;
}
