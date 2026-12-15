export const STUB_OBJECT_URL = 'blob:http://localhost/export-1';

export interface BlobDownloadStub {
  readonly createObjectURL: ReturnType<typeof vi.fn<(blob: Blob) => string>>;
  readonly revokeObjectURL: ReturnType<typeof vi.fn<(url: string) => void>>;
  readonly clickedAnchors: HTMLAnchorElement[];
  readonly restore: () => void;
}

export function stubBlobDownload(): BlobDownloadStub {
  const originalCreate = Object.getOwnPropertyDescriptor(
    URL,
    'createObjectURL'
  );
  const originalRevoke = Object.getOwnPropertyDescriptor(
    URL,
    'revokeObjectURL'
  );
  const createObjectURL = vi.fn<(blob: Blob) => string>(() => STUB_OBJECT_URL);
  const revokeObjectURL = vi.fn<(url: string) => void>();
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: createObjectURL
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: revokeObjectURL
  });
  const clickedAnchors: HTMLAnchorElement[] = [];
  const clickSpy = vi
    .spyOn(HTMLAnchorElement.prototype, 'click')
    .mockImplementation(function (this: HTMLAnchorElement) {
      clickedAnchors.push(this);
    });

  function restoreProperty(
    name: 'createObjectURL' | 'revokeObjectURL',
    descriptor: PropertyDescriptor | undefined
  ) {
    if (descriptor) {
      Object.defineProperty(URL, name, descriptor);
    } else {
      Reflect.deleteProperty(URL, name);
    }
  }

  return {
    createObjectURL,
    revokeObjectURL,
    clickedAnchors,
    restore: () => {
      clickSpy.mockRestore();
      restoreProperty('createObjectURL', originalCreate);
      restoreProperty('revokeObjectURL', originalRevoke);
    }
  };
}
