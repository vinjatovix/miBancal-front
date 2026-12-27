export const PUBLISHED_SITEMAP_URL = 'https://www.mibancal.app/sitemap.xml';

const PUBLISHED_PATHS = [
  '/plants',
  '/families',
  '/anomalies',
  '/garden-inputs',
  '/plants/tomate-anterior',
  '/families/Solanaceae',
  '/anomalies/pulgon',
  '/garden-inputs/purin'
];

export const PUBLISHED_SITEMAP = [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...PUBLISHED_PATHS.map(
    (path) => `  <url><loc>https://www.mibancal.app${path}</loc></url>`
  ),
  '</urlset>',
  ''
].join('\n');
