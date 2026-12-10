import type { MockedFunction } from 'vitest';

import type { requestAccountDeletion } from '../../../src/services/users.service';

export function holdAccountDeletion(
  deletionMock: MockedFunction<typeof requestAccountDeletion>
) {
  let resolve: () => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  deletionMock.mockImplementationOnce(
    () =>
      new Promise<void>((onResolve, onReject) => {
        resolve = onResolve;
        reject = onReject;
      })
  );
  return {
    resolve: () => resolve(),
    reject: (reason: unknown) => reject(reason)
  };
}
