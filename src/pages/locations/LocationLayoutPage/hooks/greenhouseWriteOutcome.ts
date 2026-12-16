import { t } from '../../../../i18n/core/t';
import { ApiError } from '../../../../shared/errors/ApiError';
import { NetworkError } from '../../../../shared/errors/NetworkError';
import { parseLayoutConflict } from '../../../../shared/errors/layoutConflict';
import { toUiError } from '../../../../shared/errors/toUiError';
import type { NameOf } from './layoutConflictMessages';

export type GreenhouseField = 'name' | 'width' | 'height';

export type GreenhouseWriteOutcome =
  | { readonly kind: 'done' }
  | { readonly kind: 'rule'; readonly message: string }
  | { readonly kind: 'invalid'; readonly fields: readonly GreenhouseField[] }
  | { readonly kind: 'concurrent' }
  | { readonly kind: 'notFound' }
  | { readonly kind: 'unconfirmed' }
  | { readonly kind: 'network'; readonly message: string }
  | { readonly kind: 'failed'; readonly message: string };

export type GreenhouseFailure = Exclude<
  GreenhouseWriteOutcome,
  { readonly kind: 'done' }
>;

const FIELDS: readonly GreenhouseField[] = ['name', 'width', 'height'];

function conflictOutcome(error: ApiError, nameOf: NameOf): GreenhouseFailure {
  const conflict = parseLayoutConflict(error.errors);
  if (conflict.cause === 'concurrentModification')
    return { kind: 'concurrent' };
  if (conflict.cause === 'greenhouseOverlap') {
    return {
      kind: 'rule',
      message: t('bed.layout.greenhouse.form.overlap_error', {
        name: nameOf(conflict.greenhouseId ?? '')
      })
    };
  }
  if (conflict.cause === 'structureBoundary') {
    return {
      kind: 'rule',
      message: t('bed.layout.greenhouse.form.boundary_error', {
        name: nameOf(conflict.bedId ?? '')
      })
    };
  }
  return error.errors?.conflictType
    ? { kind: 'concurrent' }
    : { kind: 'unconfirmed' };
}

function apiOutcome(error: ApiError, nameOf: NameOf): GreenhouseFailure {
  if (error.status === 409) return conflictOutcome(error, nameOf);
  if (error.status === 412) return { kind: 'concurrent' };
  if (error.status === 404) return { kind: 'notFound' };
  const fields = FIELDS.filter((field) => error.errors?.[field] !== undefined);
  if (error.status === 400 && fields.length > 0) {
    return { kind: 'invalid', fields };
  }
  return { kind: 'failed', message: toUiError(error).message };
}

export function classifyGreenhouseError(
  error: unknown,
  nameOf: NameOf
): GreenhouseFailure {
  if (error instanceof ApiError) return apiOutcome(error, nameOf);
  const message = toUiError(error).message;
  return error instanceof NetworkError
    ? { kind: 'network', message }
    : { kind: 'failed', message };
}

export function needsReload(outcome: GreenhouseWriteOutcome): boolean {
  return (
    outcome.kind === 'concurrent' ||
    outcome.kind === 'notFound' ||
    outcome.kind === 'unconfirmed'
  );
}
