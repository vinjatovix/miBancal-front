import { useMemo, type JSX } from 'react';
import { useParams } from 'react-router-dom';

import { ErrorResponse } from '../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../shared/components/Loader/Loader';
import { NotFound } from '../../../shared/components/NotFound/NotFound';
import { ApiError } from '../../../shared/errors/ApiError';
import LocationLayoutView from './LocationLayoutView';
import { SharedLocationContext } from './hooks/sharedLocation';
import { useGoneLocationRefresh } from '../../../shared/hooks/useGoneLocationRefresh';
import { useLocationCoordinates } from './hooks/useLocationCoordinates';
import { useLocationLayout } from './hooks/useLocationLayout';
import { useLostAccessCheck } from './hooks/useLostAccessCheck';

import './locationLayoutPage.css';

function LayoutNotFound(): JSX.Element {
  useGoneLocationRefresh();
  return (
    <main className="location-layout-page">
      <NotFound
        titleKey="bed.layout.not_found_title"
        messageKey="bed.layout.not_found_description"
        backTo="/locations"
        backLabelKey="bed.layout.back_to_locations"
      />
    </main>
  );
}

export default function LocationLayoutPage(): JSX.Element {
  const { id = '' } = useParams<{ readonly id: string }>();
  const { query, etag } = useLocationLayout(id);
  const location = useLocationCoordinates(id);
  const { isShared } = location;
  const name = query.data?.layout.location.name ?? '';
  const sharedLocation = useMemo(
    () => (isShared ? { id, name } : null),
    [isShared, id, name]
  );
  useLostAccessCheck(sharedLocation?.id);

  if (!id) {
    return <LayoutNotFound />;
  }

  if (query.isLoading || (location.isLoading && !query.isError)) {
    return (
      <main className="location-layout-page">
        <Loader labelKey="bed.layout.loading" />
      </main>
    );
  }

  const isGone = query.error instanceof ApiError && query.error.status === 404;
  if (isGone) {
    return <LayoutNotFound />;
  }

  if (query.isError && !query.data) {
    return (
      <main className="location-layout-page">
        <ErrorResponse error={query.error} onRetry={() => query.refetch()} />
      </main>
    );
  }

  const layout = query.data?.layout;
  if (!layout) {
    return <LayoutNotFound />;
  }

  return (
    <SharedLocationContext value={sharedLocation}>
      <LocationLayoutView
        key={id}
        id={id}
        etag={etag}
        layout={layout}
        coordinates={location.coordinates}
        reload={{
          hasFailed: query.isError,
          retry: () => void query.refetch()
        }}
      />
    </SharedLocationContext>
  );
}
