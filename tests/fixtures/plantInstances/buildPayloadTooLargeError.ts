import type { PayloadTooLargeErrorPayload } from '../../../src/types/PlantInstance/PlantInstance';

export function buildPayloadTooLargeError(): PayloadTooLargeErrorPayload {
  return {
    message: 'Request body too large',
    errors: { body: 'Exceeds the request body size limit' }
  };
}
