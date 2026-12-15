const FALLBACK_MESSAGE = 'Batch request failed';

export class BatchRequestError extends Error {
  override readonly cause: unknown;
  readonly itemIds: readonly string[];

  constructor(cause: unknown, itemIds: readonly string[]) {
    super(cause instanceof Error ? cause.message : FALLBACK_MESSAGE);
    this.name = 'BatchRequestError';
    this.cause = cause;
    this.itemIds = itemIds;
  }
}
