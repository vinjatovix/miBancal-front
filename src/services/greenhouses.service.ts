import type {
  CreateGreenhouseRequest,
  Greenhouse,
  UpdateGreenhouseRequest
} from '../types/Greenhouse/Greenhouse';
import { apiFetch } from './api';

function greenhousesPath(locationId: string): string {
  return `/api/v1/locations/${locationId}/greenhouses`;
}

function greenhousePath(locationId: string, id: string): string {
  return `${greenhousesPath(locationId)}/${id}`;
}

export function greenhouseEntityTag(version: number): string {
  return `"${version}"`;
}

export function createGreenhouse(
  locationId: string,
  body: CreateGreenhouseRequest
): Promise<Greenhouse> {
  return apiFetch(greenhousesPath(locationId), {
    method: 'POST',
    body: JSON.stringify(body)
  });
}

export function updateGreenhouse(
  locationId: string,
  id: string,
  patch: UpdateGreenhouseRequest,
  etag: string
): Promise<Greenhouse> {
  return apiFetch(greenhousePath(locationId, id), {
    method: 'PATCH',
    headers: { 'If-Match': etag },
    body: JSON.stringify(patch)
  });
}

export async function deleteGreenhouse(
  locationId: string,
  id: string,
  etag: string
): Promise<void> {
  await apiFetch<void>(greenhousePath(locationId, id), {
    method: 'DELETE',
    headers: { 'If-Match': etag }
  });
}
