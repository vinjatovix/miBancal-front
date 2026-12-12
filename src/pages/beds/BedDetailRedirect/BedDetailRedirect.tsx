import type { JSX } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { ErrorResponse } from '../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../shared/components/Loader/Loader';
import { NotFound } from '../../../shared/components/NotFound/NotFound';
import { ApiError } from '../../../shared/errors/ApiError';
import { useBedDetail } from '../hooks/useBedDetail';
import BedWithoutLocationNotice from './BedWithoutLocationNotice';

import './bedDetailRedirect.css';

const NOT_FOUND_STATUS = 404;

function isRecoverableError(error: unknown): boolean {
  if (!error) return false;
  return !(error instanceof ApiError && error.status === NOT_FOUND_STATUS);
}

function MissingBed({
  error,
  onRetry
}: {
  readonly error: unknown;
  readonly onRetry: () => void;
}): JSX.Element {
  if (isRecoverableError(error)) {
    return (
      <main className="bed-detail-redirect">
        <ErrorResponse error={error} onRetry={onRetry} />
      </main>
    );
  }
  return (
    <NotFound
      titleKey="bed.detail.not_found_title"
      messageKey="bed.detail.not_found_description"
      backTo="/beds"
      backLabelKey="bed.detail.back_to_list"
    />
  );
}

export default function BedDetailRedirect(): JSX.Element {
  const { id = '' } = useParams<{ readonly id: string }>();
  const { data: bed, isLoading, error, refetch } = useBedDetail(id);

  if (isLoading) {
    return (
      <main className="bed-detail-redirect">
        <Loader labelKey="bed.detail.loading" />
      </main>
    );
  }

  if (!bed) {
    return (
      <MissingBed
        error={error}
        onRetry={() => {
          void refetch();
        }}
      />
    );
  }

  if (bed.locationId) {
    return (
      <Navigate
        to={`/locations/${bed.locationId}/layout?bed=${bed.id}`}
        replace
      />
    );
  }

  return <BedWithoutLocationNotice bed={bed} />;
}
