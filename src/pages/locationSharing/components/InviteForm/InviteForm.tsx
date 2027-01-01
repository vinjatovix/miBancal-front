import { useState, type JSX, type SubmitEvent } from 'react';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/locationSharing';
import { validateEmail } from '../../../../shared/auth/validation';
import Button from '../../../../shared/components/Button/Button';
import TextField from '../../../../shared/components/TextField/TextField';
import { useLocationSharingMutations } from '../../hooks/useLocationSharing';
import {
  SENDING_FAILURE_KEYS,
  sharingFailureMessage
} from '../../utils/sharingFailureMessage';

const EMAIL_MIN_LENGTH = 6;
const EMAIL_MAX_LENGTH = 255;

function emailError(email: string): string | undefined {
  if (email === '') return t('locationSharing.invite.email_required');
  const hasValidLength =
    email.length >= EMAIL_MIN_LENGTH && email.length <= EMAIL_MAX_LENGTH;
  return hasValidLength && validateEmail(email) === null
    ? undefined
    : t('locationSharing.invite.email_invalid');
}

export default function InviteForm({
  locationId
}: {
  readonly locationId: string;
}): JSX.Element {
  const { invite } = useLocationSharingMutations(locationId);
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();

  const changeEmail = (value: string) => {
    setEmail(value);
    setError(undefined);
  };

  const handleSubmit = (event: SubmitEvent) => {
    event.preventDefault();
    if (invite.isPending) return;
    const trimmed = email.trim();
    const invalid = emailError(trimmed);
    setError(invalid);
    if (invalid) return;
    invite.mutate(trimmed, {
      onSuccess: () => setEmail(''),
      onError: (failure) =>
        setError(sharingFailureMessage(failure, SENDING_FAILURE_KEYS))
    });
  };

  return (
    <section
      className="location-sharing__section"
      aria-labelledby="location-invite-title"
    >
      <h2 id="location-invite-title" className="location-sharing__subtitle">
        {t('locationSharing.invite.title')}
      </h2>
      <form
        className="location-sharing__form"
        onSubmit={handleSubmit}
        noValidate
      >
        <TextField
          type="email"
          label={t('locationSharing.invite.email')}
          hint={t('locationSharing.invite.hint')}
          value={email}
          error={error}
          onChange={changeEmail}
        />
        <div>
          <Button type="submit" variant="primary" disabled={invite.isPending}>
            {invite.isPending
              ? t('locationSharing.invite.submitting')
              : t('locationSharing.invite.submit')}
          </Button>
        </div>
      </form>
      <output className="location-sharing__text">
        {invite.isSuccess &&
          t('locationSharing.invite.notice', { email: invite.data.email })}
      </output>
    </section>
  );
}
