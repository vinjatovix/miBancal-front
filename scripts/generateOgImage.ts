import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';

import { BACKGROUND_COLOR } from './maskableSvg.ts';

const ROOT = process.cwd();
const FAVICON_PATH = join(ROOT, 'public/favicon.svg');
const DEFAULT_OUTPUT_PATH = join(ROOT, 'public/og-image.png');
const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_SIZE = 300;
const LOGO_TOP = 90;
const BRAND_COLOR = '#002718';

const BACKGROUND_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <rect width="${WIDTH}" height="${HEIGHT}" fill="${BACKGROUND_COLOR}"/>
  <text x="${WIDTH / 2}" y="${LOGO_TOP + LOGO_SIZE + 120}" text-anchor="middle" font-family="sans-serif" font-size="104" font-weight="700" fill="${BRAND_COLOR}">MiBancal</text>
</svg>`;

export async function generateOgImage(
  outputPath = DEFAULT_OUTPUT_PATH
): Promise<void> {
  const logo = await sharp(readFileSync(FAVICON_PATH))
    .resize(LOGO_SIZE, LOGO_SIZE)
    .png()
    .toBuffer();
  await sharp(Buffer.from(BACKGROUND_SVG))
    .composite([{ input: logo, top: LOGO_TOP, left: (WIDTH - LOGO_SIZE) / 2 }])
    .png()
    .toFile(outputPath);
}

if (process.argv[1]?.endsWith('generateOgImage.ts')) {
  generateOgImage().catch((error: unknown) => {
    console.error('No se pudo generar la imagen social:', error);
    process.exit(1);
  });
}
