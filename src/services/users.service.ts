import {
  apiFetch,
  apiFetchResponse,
  apiFetchWithMeta,
  readResponseBlob
} from './api';
import { MUTATION_TIMEOUT_MS } from './requestSignal';
import { UnexpectedResponseBodyError } from '../shared/errors/UnexpectedResponseBodyError';
import { isJsonObjectText } from '../shared/utils/isJsonObjectText';
import { resolveExportFileName } from '../shared/utils/personalDataExportFileName';
import type {
  UserLookupView,
  UserRolesView,
  ChangeUserRolesRequest,
  PersonalDataExportFile
} from '../types/users';

export async function lookupUser(query: {
  email?: string;
  username?: string;
}): Promise<{ user: UserLookupView; etag: string }> {
  const params = new URLSearchParams();
  if (query.email) params.append('email', query.email);
  if (query.username) params.append('username', query.username);
  const result = await apiFetchWithMeta<UserLookupView>(
    `/api/v1/users/lookup?${params.toString()}`
  );
  if (result.etag === null) throw new Error('ETag missing');
  return { user: result.data, etag: result.etag };
}

export async function changeUserRoles(
  userId: string,
  delta: ChangeUserRolesRequest,
  etag: string
): Promise<{ userRoles: UserRolesView; etag: string }> {
  const result = await apiFetchWithMeta<UserRolesView>(
    `/api/v1/users/${userId}/roles`,
    {
      method: 'PATCH',
      body: JSON.stringify(delta),
      headers: { 'If-Match': etag }
    }
  );
  if (result.etag === null) throw new Error('ETag missing');
  return { userRoles: result.data, etag: result.etag };
}

export async function exportPersonalData(
  signal?: AbortSignal
): Promise<PersonalDataExportFile> {
  const response = await apiFetchResponse('/api/v1/users/me/export', {
    method: 'GET',
    timeout: MUTATION_TIMEOUT_MS,
    signal
  });
  const blob = await readResponseBlob(response);
  if (!isJsonObjectText(await blob.text())) {
    throw new UnexpectedResponseBodyError();
  }
  const fileName = resolveExportFileName(
    response.headers.get('Content-Disposition'),
    new Date()
  );
  return { blob, fileName };
}

export async function requestAccountDeletion(): Promise<void> {
  await apiFetch<void>('/api/v1/users/me', { method: 'DELETE' });
}
