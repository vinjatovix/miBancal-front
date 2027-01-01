import { useState, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/locationSharing';
import Button from '../../../../shared/components/Button/Button';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../shared/components/Loader/Loader';
import { ConfirmModal } from '../../../../shared/components/Modal/ConfirmModal';
import { useToastActions } from '../../../../shared/toast/useToast';
import { formatInstantDay } from '../../../../shared/utils/formatInstantDay';
import type { LocationEditor } from '../../../../types/Location/LocationSharing';
import {
  useLocationEditors,
  useLocationSharingMutations
} from '../../hooks/useLocationSharing';
import {
  PEOPLE_FAILURE_KEYS,
  sharingFailureMessage
} from '../../utils/sharingFailureMessage';
import PeopleList from '../PeopleList/PeopleList';

const TITLE_ID = 'location-editors-title';

export default function LocationEditorsSection({
  locationId
}: {
  readonly locationId: string;
}): JSX.Element {
  const query = useLocationEditors(locationId);
  const { revoke } = useLocationSharingMutations(locationId);
  const { showErrorToast, showSuccessToast } = useToastActions();
  const [revoking, setRevoking] = useState<LocationEditor | null>(null);

  const handleRevoke = ({ id, username: name }: LocationEditor) =>
    revoke.mutate(id, {
      onSuccess: () =>
        showSuccessToast(t('locationSharing.editors.revoked', { name })),
      onError: (error) =>
        showErrorToast(null, sharingFailureMessage(error, PEOPLE_FAILURE_KEYS)),
      onSettled: () => setRevoking(null)
    });

  const items = (query.data ?? []).map((editor) => ({
    id: editor.id,
    name: editor.username,
    detail: t('locationSharing.editors.since', {
      day: formatInstantDay(editor.since)
    }),
    action: (
      <Button
        variant="secondary"
        size="sm"
        aria-label={t('locationSharing.editors.revoke_label', {
          name: editor.username
        })}
        onClick={() => setRevoking(editor)}
      >
        {t('locationSharing.editors.revoke')}
      </Button>
    )
  }));

  return (
    <section className="location-sharing__section" aria-labelledby={TITLE_ID}>
      <h2 id={TITLE_ID} className="location-sharing__subtitle">
        {t('locationSharing.editors.title')}
      </h2>
      {query.isPending && <Loader labelKey="locationSharing.editors.loading" />}
      {query.isError && (
        <ErrorResponse
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && items.length === 0 && (
        <p className="location-sharing__text">
          {t('locationSharing.editors.empty')}
        </p>
      )}
      {query.isSuccess && items.length > 0 && (
        <PeopleList labelledBy={TITLE_ID} items={items} />
      )}
      {revoking && (
        <ConfirmModal
          isOpen
          variant="warning"
          title={t('locationSharing.editors.revoke_title')}
          prompt={t('locationSharing.editors.revoke_prompt', {
            name: revoking.username
          })}
          confirmText={t('locationSharing.editors.revoke')}
          loadingText={t('locationSharing.editors.revoking')}
          isLoading={revoke.isPending}
          onConfirm={() => handleRevoke(revoking)}
          onCancel={() => setRevoking(null)}
        />
      )}
    </section>
  );
}
