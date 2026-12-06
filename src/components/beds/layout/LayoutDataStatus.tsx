import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import { ErrorResponse } from '../../../shared/components/ErrorResponse/ErrorResponse';
import { Spinner } from '../../../shared/components/Spinner/Spinner';

import './layoutDataStatus.css';

export interface LayoutReadStatus {
  readonly error: unknown;
  readonly retry: () => void;
}

export interface LayoutDataStatusProps {
  readonly isLoading: boolean;
  readonly crops: LayoutReadStatus;
  readonly plants: LayoutReadStatus;
  readonly associations: LayoutReadStatus;
}

interface FailedRead {
  readonly titleKey: I18nKey;
  readonly read: LayoutReadStatus;
}

function hasError(read: LayoutReadStatus): boolean {
  return read.error !== null && read.error !== undefined;
}

function failedReads({
  crops,
  plants,
  associations
}: LayoutDataStatusProps): readonly FailedRead[] {
  const reads: readonly FailedRead[] = [
    { titleKey: 'bed.layout.crops_error', read: crops },
    { titleKey: 'bed.layout.plants_error', read: plants },
    { titleKey: 'bed.layout.associations_error', read: associations }
  ];
  return reads.filter((entry) => hasError(entry.read));
}

export default function LayoutDataStatus(props: LayoutDataStatusProps) {
  const failures = failedReads(props);
  if (!props.isLoading && failures.length === 0) return null;

  return (
    <div className="layout-data-status">
      {props.isLoading && <Spinner labelKey="bed.layout.data_loading" />}
      {failures.map(({ titleKey, read }) => (
        <section key={titleKey} className="layout-data-status__error">
          <h2 className="layout-data-status__title">{t(titleKey)}</h2>
          <ErrorResponse error={read.error} onRetry={read.retry} />
        </section>
      ))}
    </div>
  );
}
