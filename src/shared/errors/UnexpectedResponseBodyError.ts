export class UnexpectedResponseBodyError extends Error {
  constructor() {
    super('Unexpected response body');
    this.name = 'UnexpectedResponseBodyError';
  }
}
