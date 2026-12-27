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

export const DELETION_UNCONFIRMED =
  'No sabemos si tu petición ha llegado. Revisa tu conexión y prueba otra vez.';
export const DELETION_NOT_REGISTERED =
  'El borrado no se ha registrado. Tu cuenta sigue abierta. Inténtalo de nuevo.';
export const DELETION_PROBABLY_REGISTERED =
  'Tu sesión se ha cerrado. Lo más probable es que ya tengamos tu petición de borrar la cuenta. Para saberlo, prueba a entrar: si no puedes, la tenemos.';
export const DELETION_MAYBE_REGISTERED =
  'Pediste borrar tu cuenta y no sabemos si la petición nos llegó. Para saberlo, prueba a entrar: si no puedes, la tenemos.';
