import type { MockedFunction } from 'vitest';

import type { exportPersonalData } from '../../../src/services/users.service';
import { LOCATION_PERMISSIONS } from '../../../src/types/Location/Location';
import type { PersonalDataExportFile } from '../../../src/types/users';

type JsonRecord = Readonly<Record<string, unknown>>;

export interface PersonalDataExportFixture {
  readonly exportedAt: string;
  readonly formatVersion: number;
  readonly account: JsonRecord;
  readonly locations: readonly JsonRecord[];
  readonly beds: readonly JsonRecord[];
  readonly greenhouses: readonly JsonRecord[];
  readonly crops: readonly JsonRecord[];
  readonly seedLots: readonly JsonRecord[];
  readonly reminders: readonly JsonRecord[];
  readonly cultivationLogEntries: readonly JsonRecord[];
  readonly bookmarks: readonly JsonRecord[];
  readonly plantLikes: readonly JsonRecord[];
  readonly sharedLocations: readonly JsonRecord[];
  readonly receivedInvitations: readonly JsonRecord[];
  readonly locationEditors: readonly JsonRecord[];
  readonly invitedEmails: readonly JsonRecord[];
  readonly sharedCultivationLogEntries: readonly JsonRecord[];
  readonly sharedReminders: readonly JsonRecord[];
}

const USER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const LOCATION_ID = '3fa85f64-5717-4562-b3fc-2c963f66afa6';
const BED_ID = '9b2f4c1e-8a3d-4e6f-9c0b-1d2e3f4a5b6c';
const GREENHOUSE_ID = '5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f';
const DELETED_GREENHOUSE_ID = '6d7e8f9a-0b1c-4d2e-9f3a-4b5c6d7e8f9a';
const CROP_ID = '1e2d3c4b-5a69-4788-9a0b-c1d2e3f4a5b6';
const SEED_LOT_ID = '4a5b6c7d-8e9f-4a0b-8c1d-2e3f4a5b6c7d';
const REMINDER_ID = '2f3e4d5c-6b7a-4899-8a0b-c1d2e3f4a5b7';
const CULTIVATION_LOG_ENTRY_ID = '3a4f5e6d-7c8b-4a9a-8b0c-d1e2f3a4b5c8';
const SHARED_LOCATION_ID = '4b5c6d7e-8f9a-4b0c-9d1e-2f3a4b5c6d7e';
const INVITATION_ID = '5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e90';
const PLANT_ID = '678efda2-ac3d-4623-81cd-fc1d0ab80315';
const CREATED_AT = '2026-03-01T09:00:00.000Z';
const UPDATED_AT = '2026-11-20T18:30:00.000Z';
const INVITATION_EXPIRES_AT = '2026-11-27T18:30:00.000Z';

const PLANT_REFERENCE = {
  id: PLANT_ID,
  name: 'Tomate',
  scientificName: 'Solanum lycopersicum'
};

function buildExportedAccount(): JsonRecord {
  return {
    id: USER_ID,
    email: 'hortelana@example.com',
    username: 'hortelana',
    emailValidated: true,
    signInMethods: [{ provider: 'local', linkedAt: CREATED_AT }],
    roles: ['user'],
    createdAt: CREATED_AT,
    updatedAt: UPDATED_AT
  };
}

export function buildPersonalDataExport(
  overrides: Partial<PersonalDataExportFixture> = {}
): PersonalDataExportFixture {
  return {
    exportedAt: '2026-12-10T10:15:00.000Z',
    formatVersion: 1,
    account: buildExportedAccount(),
    locations: [],
    beds: [],
    greenhouses: [],
    crops: [],
    seedLots: [],
    reminders: [],
    cultivationLogEntries: [],
    bookmarks: [],
    plantLikes: [],
    sharedLocations: [],
    receivedInvitations: [],
    locationEditors: [],
    invitedEmails: [],
    sharedCultivationLogEntries: [],
    sharedReminders: [],
    ...overrides
  };
}

export function buildPersonalDataExportWithOneOfEach(): PersonalDataExportFixture {
  return buildPersonalDataExport({
    locations: [
      {
        id: LOCATION_ID,
        name: 'Huerto de casa',
        latitude: 40.4168,
        longitude: -3.7038,
        status: 'deleted',
        deletedAt: UPDATED_AT,
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      }
    ],
    beds: [
      {
        id: BED_ID,
        locationId: LOCATION_ID,
        name: 'Bancal norte',
        width: 120,
        height: 300,
        depth: 40,
        shape: { kind: 'rectangle' },
        status: 'active',
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      }
    ],
    greenhouses: [
      {
        id: GREENHOUSE_ID,
        locationId: LOCATION_ID,
        name: 'Invernadero norte',
        width: 600,
        height: 300,
        shape: { kind: 'rectangle' },
        position: { x: 0, y: 0 },
        rotation: 0,
        status: 'active',
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      },
      {
        id: DELETED_GREENHOUSE_ID,
        locationId: LOCATION_ID,
        name: 'Invernadero viejo',
        width: 400,
        height: 200,
        shape: { kind: 'rectangle' },
        status: 'deleted',
        deletedAt: UPDATED_AT,
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      }
    ],
    crops: [
      {
        id: CROP_ID,
        bedId: BED_ID,
        plant: PLANT_REFERENCE,
        growthStatus: 'harvested',
        instanceStatus: 'removed',
        sownAt: '2026-03-15',
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      }
    ],
    seedLots: [
      {
        id: SEED_LOT_ID,
        plant: PLANT_REFERENCE,
        origin: 'purchased',
        supplier: 'Vivero del barrio',
        purchasedAt: '2026-02-14',
        status: 'active',
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      }
    ],
    reminders: [
      {
        id: REMINDER_ID,
        scope: 'crops',
        bedId: BED_ID,
        plantInstanceIds: [CROP_ID],
        type: 'watering',
        scheduledDate: '2026-06-01',
        status: 'completed',
        origin: 'user',
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      }
    ],
    cultivationLogEntries: [
      {
        id: CULTIVATION_LOG_ENTRY_ID,
        scope: 'bed',
        bedId: BED_ID,
        plant: PLANT_REFERENCE,
        type: 'harvest',
        date: '2026-07-20',
        details: { yieldGrams: 850 },
        notes: 'Primera cosecha del verano',
        recordedAt: UPDATED_AT
      }
    ],
    bookmarks: [{ plant: PLANT_REFERENCE, bookmarkedAt: CREATED_AT }],
    plantLikes: [{ plant: PLANT_REFERENCE, likedAt: CREATED_AT }],
    sharedLocations: [
      {
        locationId: SHARED_LOCATION_ID,
        name: 'Huerto del barrio',
        ownerUsername: 'vecina',
        permission: LOCATION_PERMISSIONS.editor,
        since: CREATED_AT
      }
    ],
    receivedInvitations: [
      {
        id: INVITATION_ID,
        locationName: 'Huerto escolar',
        invitedBy: 'maestro',
        status: 'pending',
        sentAt: UPDATED_AT,
        expiresAt: INVITATION_EXPIRES_AT
      }
    ],
    locationEditors: [
      {
        locationId: LOCATION_ID,
        username: 'hermana',
        permission: LOCATION_PERMISSIONS.editor,
        since: CREATED_AT
      }
    ],
    invitedEmails: [
      {
        locationId: LOCATION_ID,
        email: 'amigo@example.com',
        sentAt: UPDATED_AT,
        expiresAt: INVITATION_EXPIRES_AT
      }
    ],
    sharedCultivationLogEntries: [
      {
        id: CULTIVATION_LOG_ENTRY_ID,
        scope: 'bed',
        bedId: BED_ID,
        plant: PLANT_REFERENCE,
        type: 'harvest',
        date: '2026-07-20',
        details: { yieldGrams: 850 },
        notes: 'Primera cosecha del verano',
        recordedAt: UPDATED_AT
      }
    ],
    sharedReminders: [
      {
        id: REMINDER_ID,
        scope: 'crops',
        bedId: BED_ID,
        plantInstanceIds: [CROP_ID],
        type: 'watering',
        scheduledDate: '2026-06-01',
        status: 'completed',
        origin: 'user',
        createdAt: CREATED_AT,
        updatedAt: UPDATED_AT
      }
    ]
  });
}

export const PERSONAL_DATA_EXPORT_FILE: PersonalDataExportFile = {
  blob: new Blob(['{"formatVersion":1}'], { type: 'application/json' }),
  fileName: 'agro-data-export-2026-12-10.json'
};

export function holdPersonalDataExport(
  exportMock: MockedFunction<typeof exportPersonalData>
) {
  let resolve: (file: PersonalDataExportFile) => void = () => {};
  let reject: (reason: unknown) => void = () => {};
  exportMock.mockImplementationOnce(
    () =>
      new Promise<PersonalDataExportFile>((onResolve, onReject) => {
        resolve = onResolve;
        reject = onReject;
      })
  );
  return {
    resolve: (file: PersonalDataExportFile) => resolve(file),
    reject: (reason: unknown) => reject(reason)
  };
}
