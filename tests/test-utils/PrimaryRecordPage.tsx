import { useQuery } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { useParams } from 'react-router-dom';

import { useScrollRestore } from '../../src/components/layout/useScrollRestore';
import { usePrimaryRecordAddress } from '../../src/shared/seo/usePrimaryRecordAddress';
import { readRecord, toQueryKey } from './primaryRecord';

function RecordPage({ startsEditing }: { readonly startsEditing: boolean }) {
  const [isEditing, setIsEditing] = useState(startsEditing);
  const { key = '' } = useParams();
  const query = useQuery({
    queryKey: toQueryKey(key),
    queryFn: () => readRecord(key),
    staleTime: Infinity
  });
  const record = query.data;
  const primaryKey = record?.slug ?? record?.id;
  usePrimaryRecordAddress({
    routeKey: key,
    primary: primaryKey
      ? { key: primaryKey, path: `/records/${encodeURIComponent(primaryKey)}` }
      : undefined,
    query,
    toQueryKey,
    isEditing
  });
  return (
    <>
      <p>{record?.name ?? 'Cargando'}</p>
      {isEditing && (
        <button type="button" onClick={() => setIsEditing(false)}>
          Terminar
        </button>
      )}
    </>
  );
}

function ScrollRestoringLayout({ children }: { readonly children: ReactNode }) {
  useScrollRestore();
  return children;
}

export function PrimaryRecordPage({
  startsEditing
}: {
  readonly startsEditing: boolean;
}) {
  return (
    <ScrollRestoringLayout>
      <RecordPage startsEditing={startsEditing} />
    </ScrollRestoringLayout>
  );
}
