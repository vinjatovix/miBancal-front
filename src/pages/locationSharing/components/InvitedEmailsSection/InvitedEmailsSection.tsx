import { useState, type JSX } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/locationSharing';
import Button from '../../../../shared/components/Button/Button';
import { ErrorResponse } from '../../../../shared/components/ErrorResponse/ErrorResponse';
import { Loader } from '../../../../shared/components/Loader/Loader';
import { ConfirmModal } from '../../../../shared/components/Modal/ConfirmModal';
import { useToastActions } from '../../../../shared/toast/useToast';
import { formatInstantDay } from '../../../../shared/utils/formatInstantDay';
import type { InvitedEmail } from '../../../../types/Location/LocationSharing';
import {
  useInvitedEmails,
  useLocationSharingMutations
} from '../../hooks/useLocationSharing';
import {
  PEOPLE_FAILURE_KEYS,
  sharingFailureMessage
} from '../../utils/sharingFailureMessage';
import PeopleList from '../PeopleList/PeopleList';

const TITLE_ID = 'invited-emails-title';

export default function InvitedEmailsSection({
  locationId
}: {
  readonly locationId: string;
}): JSX.Element {
  const query = useInvitedEmails(locationId);
  const { withdraw } = useLocationSharingMutations(locationId);
  const { showErrorToast, showSuccessToast } = useToastActions();
  const [withdrawing, setWithdrawing] = useState<InvitedEmail | null>(null);

  const handleWithdraw = ({ id }: InvitedEmail) =>
    withdraw.mutate(id, {
      onSuccess: () => showSuccessToast(t('locationSharing.emails.withdrawn')),
      onError: (error) =>
        showErrorToast(null, sharingFailureMessage(error, PEOPLE_FAILURE_KEYS)),
      onSettled: () => setWithdrawing(null)
    });

  const items = (query.data ?? []).map((invited) => ({
    id: invited.id,
    name: invited.email,
    detail: t('locationSharing.emails.expires', {
      day: formatInstantDay(invited.expiresAt)
    }),
    action: (
      <Button
        variant="secondary"
        size="sm"
        aria-label={t('locationSharing.emails.withdraw_label', {
          email: invited.email
        })}
        onClick={() => setWithdrawing(invited)}
      >
        {t('locationSharing.emails.withdraw')}
      </Button>
    )
  }));

  return (
    <section className="location-sharing__section" aria-labelledby={TITLE_ID}>
      <h2 id={TITLE_ID} className="location-sharing__subtitle">
        {t('locationSharing.emails.title')}
      </h2>
      {query.isPending && <Loader labelKey="locationSharing.emails.loading" />}
      {query.isError && (
        <ErrorResponse
          error={query.error}
          onRetry={() => void query.refetch()}
        />
      )}
      {query.isSuccess && items.length === 0 && (
        <p className="location-sharing__text">
          {t('locationSharing.emails.empty')}
        </p>
      )}
      {query.isSuccess && items.length > 0 && (
        <PeopleList labelledBy={TITLE_ID} items={items} />
      )}
      {withdrawing && (
        <ConfirmModal
          isOpen
          variant="warning"
          title={t('locationSharing.emails.withdraw_title')}
          prompt={t('locationSharing.emails.withdraw_prompt', {
            email: withdrawing.email
          })}
          confirmText={t('locationSharing.emails.withdraw')}
          loadingText={t('locationSharing.emails.withdrawing')}
          isLoading={withdraw.isPending}
          onConfirm={() => handleWithdraw(withdrawing)}
          onCancel={() => setWithdrawing(null)}
        />
      )}
    </section>
  );
}
