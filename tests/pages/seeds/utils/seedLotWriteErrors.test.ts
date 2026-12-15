import { describe, expect, it } from 'vitest';

import {
  classifySeedLotWriteError,
  type SeedLotWriteFailure
} from '../../../../src/pages/seeds/utils/seedLotWriteErrors';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';

describe('classifySeedLotWriteError', () => {
  it('classifies 400 with field errors', () => {
    const error = new ApiError('Bad Request', 400, {
      variety: 'Variedad demasiado larga',
      season: 'Temporada no válida'
    });

    const failure = classifySeedLotWriteError(error);

    expect(failure).toEqual<SeedLotWriteFailure>({
      kind: 'fieldErrors',
      errors: {
        variety: 'Variedad demasiado larga',
        season: 'Temporada no válida'
      }
    });
  });

  it('classifies 404 as notFound', () => {
    const error = new ApiError('Not Found', 404);

    const failure = classifySeedLotWriteError(error);

    expect(failure).toEqual<SeedLotWriteFailure>({ kind: 'notFound' });
  });

  it('classifies 409 as conflict', () => {
    const error = new ApiError('Conflict', 409);

    const failure = classifySeedLotWriteError(error);

    expect(failure).toEqual<SeedLotWriteFailure>({ kind: 'conflict' });
  });

  it.each([
    ['PreconditionFailedError', new PreconditionFailedError()],
    ['ApiError 412', new ApiError('Precondition Failed', 412)]
  ])('classifies %s as conflictVersion', (_label, error) => {
    const failure = classifySeedLotWriteError(error);

    expect(failure).toEqual<SeedLotWriteFailure>({ kind: 'conflictVersion' });
  });

  it.each([
    ['NetworkError', new NetworkError('offline')],
    ['ApiError 500', new ApiError('Server Error', 500)],
    ['generic Error', new Error('Something broke')],
    ['string', 'unknown error']
  ])('classifies %s as unexpected', (_label, error) => {
    const failure = classifySeedLotWriteError(error);

    expect(failure).toEqual<SeedLotWriteFailure>({
      kind: 'unexpected',
      error
    });
  });
});
