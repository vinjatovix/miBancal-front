import { describe, expect, it } from 'vitest';

import {
  buildGrantedLocationAccess,
  buildInvitationRequestAccepted,
  buildInvitedEmail,
  buildLocationEditor,
  buildLocationInvitation,
  SHARED_LOCATION_ID
} from '../fixtures/locationSharing/buildLocationSharing';
import { validateRequest, validateSchema } from './openApiContract';

const PAGE = 'pagination[page]=1&pagination[limit]=100';

describe('location sharing contract', () => {
  it.each([
    ['LocationInvitation', buildLocationInvitation()],
    ['InvitedEmail', buildInvitedEmail()],
    ['InvitationRequestAccepted', buildInvitationRequestAccepted()],
    ['LocationEditor', buildLocationEditor()],
    ['GrantedLocationAccess', buildGrantedLocationAccess()]
  ])('has a %s fixture that follows the contract', (schema, fixture) => {
    expect(validateSchema(schema, fixture)).toEqual([]);
  });

  it.each([
    `/api/v1/location-invitations?${PAGE}`,
    `/api/v1/locations/${SHARED_LOCATION_ID}/invited-emails?${PAGE}`,
    `/api/v1/locations/${SHARED_LOCATION_ID}/editors?${PAGE}`,
    `/api/v1/seed-lots?filter[locationId][eq]=${SHARED_LOCATION_ID}&${PAGE}`
  ])('declares the read %s', (url) => {
    expect(validateRequest('get', url)).toEqual([]);
  });
});
