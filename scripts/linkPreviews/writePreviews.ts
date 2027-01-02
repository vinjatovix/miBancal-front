import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';

import type { PagePreview } from './recordPreview.ts';
import { previewFileName, renderPreviewHtml } from './renderPreviewHtml.ts';

export async function writePreviews(
  outputFolder: string,
  previews: readonly PagePreview[]
): Promise<void> {
  if (previews.length === 0) return;
  const pageHtml = await readFile(join(outputFolder, 'index.html'), 'utf8');
  for (const preview of previews) {
    const file = join(outputFolder, previewFileName(preview.path));
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, renderPreviewHtml(pageHtml, preview));
  }
}
