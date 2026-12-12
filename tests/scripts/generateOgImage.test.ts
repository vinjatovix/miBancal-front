import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterAll, describe, expect, it } from 'vitest';

import { generateOgImage } from '../../scripts/generateOgImage';

describe('generateOgImage', () => {
  const directory = mkdtempSync(join(tmpdir(), 'og-image-'));

  afterAll(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it('writes a 1200x630 PNG image', async () => {
    const outputPath = join(directory, 'og-image.png');

    await generateOgImage(outputPath);

    const metadata = await sharp(outputPath).metadata();
    expect(metadata).toMatchObject({
      format: 'png',
      width: 1200,
      height: 630
    });
  });

  it('draws the logo centred at the top of the image', async () => {
    const outputPath = join(directory, 'og-image-logo.png');
    await generateOgImage(outputPath);

    const logoArea = await sharp(outputPath)
      .extract({ left: 450, top: 90, width: 300, height: 300 })
      .toBuffer();
    const { channels } = await sharp(logoArea).stats();

    expect(channels.some(({ min, max }) => min !== max)).toBe(true);
  });
});
