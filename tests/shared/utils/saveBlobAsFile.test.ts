import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { saveBlobAsFile } from '../../../src/shared/utils/saveBlobAsFile';
import {
  STUB_OBJECT_URL,
  stubBlobDownload,
  type BlobDownloadStub
} from '../../test-utils/stubBlobDownload';

const FILE_NAME = 'agro-data-export-2026-12-10.json';

describe('saveBlobAsFile', () => {
  let download: BlobDownloadStub;

  beforeEach(() => {
    vi.useFakeTimers();
    download = stubBlobDownload();
  });

  afterEach(() => {
    vi.useRealTimers();
    download.restore();
  });

  it('creates an object url from the same blob', () => {
    const blob = new Blob(['{}'], { type: 'application/json' });

    saveBlobAsFile(blob, FILE_NAME);

    expect(download.createObjectURL).toHaveBeenCalledExactlyOnceWith(blob);
  });

  it('clicks a download link once with the file name and the blob url', () => {
    saveBlobAsFile(new Blob(['{}']), FILE_NAME);

    expect(download.clickedAnchors).toHaveLength(1);
    const [anchor] = download.clickedAnchors;
    expect(anchor?.download).toBe(FILE_NAME);
    expect(anchor?.href).toBe(STUB_OBJECT_URL);
  });

  it('removes the link from the document after clicking it', () => {
    saveBlobAsFile(new Blob(['{}']), FILE_NAME);

    expect(download.clickedAnchors[0]?.isConnected).toBe(false);
    expect(document.querySelector('a[download]')).toBeNull();
  });

  it('revokes the object url only on the next tick', () => {
    saveBlobAsFile(new Blob(['{}']), FILE_NAME);

    expect(download.revokeObjectURL).not.toHaveBeenCalled();
    vi.runAllTimers();
    expect(download.revokeObjectURL).toHaveBeenCalledExactlyOnceWith(
      STUB_OBJECT_URL
    );
  });
});
