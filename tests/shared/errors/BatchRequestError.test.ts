import { describe, expect, it } from 'vitest';
import { ApiError } from '../../../src/shared/errors/ApiError';
import { BatchRequestError } from '../../../src/shared/errors/BatchRequestError';

describe('BatchRequestError', () => {
  it('is an Error named BatchRequestError', () => {
    const error = new BatchRequestError(new Error('boom'), ['a']);

    expect(error).toBeInstanceOf(Error);
    expect(error.name).toBe('BatchRequestError');
  });

  it('keeps the cause and the item ids in the received order', () => {
    const cause = new ApiError('conflict', 409);
    const error = new BatchRequestError(cause, ['c', 'a', 'b']);

    expect(error.cause).toBe(cause);
    expect(error.itemIds).toEqual(['c', 'a', 'b']);
  });

  it('copies the message of an Error cause', () => {
    const error = new BatchRequestError(new ApiError('conflict', 409), []);

    expect(error.message).toBe('conflict');
  });

  it('uses a fixed non-empty message when the cause is not an Error', () => {
    const error = new BatchRequestError('offline', []);

    expect(error.message).not.toBe('');
    expect(error.message).not.toBe('offline');
  });
});
