import { describe, expect, it } from 'vitest';

import {
  mapReminderWriteError,
  type ReminderWriteFailure
} from '../../../../src/pages/reminders/utils/reminderWriteErrors';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { PreconditionFailedError } from '../../../../src/shared/errors/PreconditionFailedError';

describe('mapReminderWriteError on create', () => {
  it('maps 400 naming refused crops to cropInOtherBed', () => {
    const error = new ApiError('Bad Request', 400, {
      'plantInstanceIds.2': 'must live in the reminder bed'
    });

    const result = mapReminderWriteError(error, { kind: 'create' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'cropInOtherBed' });
  });

  it('maps 400 about the whole set to fieldErrors', () => {
    const error = new ApiError('Bad Request', 400, {
      plantInstanceIds: 'must not repeat a crop'
    });

    const result = mapReminderWriteError(error, { kind: 'create' });

    expect(result).toEqual<ReminderWriteFailure>({
      kind: 'fieldErrors',
      errors: { plantInstanceIds: 'must not repeat a crop' }
    } as ReminderWriteFailure);
  });

  it('maps 400 with other errors to fieldErrors', () => {
    const error = new ApiError('Bad Request', 400, {
      notes: 'Notas demasiado largas'
    });

    const result = mapReminderWriteError(error, { kind: 'create' });

    expect(result).toEqual<ReminderWriteFailure>({
      kind: 'fieldErrors',
      errors: { notes: 'Notas demasiado largas' }
    });
  });

  it('maps 404 to gardenMissing', () => {
    const error = new ApiError('Not Found', 404, {
      'plantInstanceIds.0': 'not found'
    });

    const result = mapReminderWriteError(error, { kind: 'create' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'gardenMissing' });
  });

  it('maps 409 naming crops that no longer grow to cropNotAlive', () => {
    const error = new ApiError('Conflict', 409, {
      'plantInstanceIds.0': 'no longer grows: it is harvested or dead',
      'plantInstanceIds.3': 'no longer grows: it is harvested or dead'
    });

    const result = mapReminderWriteError(error, { kind: 'create' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'cropNotAlive' });
  });

  it('maps 409 without refused crops to duplicateId', () => {
    const error = new ApiError('Conflict', 409);

    const result = mapReminderWriteError(error, { kind: 'create' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'duplicateId' });
  });
});

describe('mapReminderWriteError on update', () => {
  it('maps 400 with errors to fieldErrors including dismissedReason', () => {
    const error = new ApiError('Bad Request', 400, {
      dismissedReason: 'Demasiado largo'
    });

    const result = mapReminderWriteError(error, { kind: 'update' });

    expect(result).toEqual<ReminderWriteFailure>({
      kind: 'fieldErrors',
      errors: { dismissedReason: 'Demasiado largo' }
    });
  });

  it('maps 404 to notFound', () => {
    const error = new ApiError('Not Found', 404);

    const result = mapReminderWriteError(error, { kind: 'update' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'notFound' });
  });

  it('maps 409 to typeLocked', () => {
    const error = new ApiError('Conflict', 409);

    const result = mapReminderWriteError(error, { kind: 'update' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'typeLocked' });
  });

  it.each([
    ['PreconditionFailedError', new PreconditionFailedError()],
    ['ApiError 412', new ApiError('Precondition Failed', 412)]
  ])('maps %s to conflictVersion', (_label, error) => {
    const result = mapReminderWriteError(error, { kind: 'update' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'conflictVersion' });
  });
});

describe('mapReminderWriteError on delete', () => {
  it('maps 404 to notFound', () => {
    const error = new ApiError('Not Found', 404);

    const result = mapReminderWriteError(error, { kind: 'delete' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'notFound' });
  });

  it.each([
    ['PreconditionFailedError', new PreconditionFailedError()],
    ['ApiError 412', new ApiError('Precondition Failed', 412)]
  ])('maps %s to conflictVersion', (_label, error) => {
    const result = mapReminderWriteError(error, { kind: 'delete' });

    expect(result).toEqual<ReminderWriteFailure>({ kind: 'conflictVersion' });
  });
});

describe('mapReminderWriteError unexpected cases', () => {
  it.each([
    ['NetworkError', new NetworkError('Failed to fetch')],
    ['ApiError 500', new ApiError('Internal Error', 500)],
    ['ApiError 428', new ApiError('Precondition Required', 428)],
    ['generic Error', new Error('Something broke')],
    ['string', 'unknown error']
  ])('maps %s to unexpected', (_label, error) => {
    const result = mapReminderWriteError(error, { kind: 'update' });

    expect(result).toEqual<ReminderWriteFailure>({
      kind: 'unexpected',
      error
    });
  });
});
