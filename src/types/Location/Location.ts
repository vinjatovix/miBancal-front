export const LOCATION_PERMISSIONS = {
  owner: 'owner',
  editor: 'editor'
} as const;

export type LocationPermission =
  (typeof LOCATION_PERMISSIONS)[keyof typeof LOCATION_PERMISSIONS];

export interface Location {
  readonly id: string;
  readonly name: string;
  readonly latitude?: number;
  readonly longitude?: number;
  readonly northAngle?: number;
  readonly createdAt: string;
  readonly createdBy: string;
  readonly updatedAt: string;
  readonly updatedBy: string;
  readonly version: number;
  readonly permission?: LocationPermission;
  readonly ownerUsername?: string;
}

export interface CreateLocationRequest {
  readonly id: string;
  readonly name: string;
  readonly latitude?: number | null;
  readonly longitude?: number | null;
  readonly northAngle?: number | null;
}

export interface UpdateLocationRequest {
  readonly name?: string;
  readonly latitude?: number | null;
  readonly longitude?: number | null;
  readonly northAngle?: number | null;
}
