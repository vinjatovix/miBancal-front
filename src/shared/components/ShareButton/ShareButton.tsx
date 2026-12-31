import { t } from '../../../i18n/core/t';
import { useShareLink, type ShareLinkOptions } from '../../hooks/useShareLink';
import { ActionButton } from '../ActionButtons';

export function ShareButton({ name, path }: ShareLinkOptions) {
  const { share, isSharing } = useShareLink({ name, path });

  return (
    <ActionButton
      icon="share"
      label={t('shareRecord.label')}
      ariaLabel={t('shareRecord.aria_label', { name })}
      disabled={isSharing}
      onClick={() => void share()}
    />
  );
}
