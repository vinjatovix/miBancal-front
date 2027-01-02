import { useNavigate } from 'react-router-dom';

import { t } from '../../../../i18n/core/t';
import '../../../../i18n/messages/reminderCompletion';
import Button from '../../../../shared/components/Button/Button';
import Modal from '../../../../shared/components/Modal/Modal';
import { reminderTypeKey } from '../../utils/reminderTexts';
import type { ReminderView } from '../../utils/reminderView';

export interface ReminderPlanDialogProps {
  readonly view: ReminderView;
  readonly isSending: boolean;
  readonly onDone: () => void;
  readonly onClose: () => void;
}

export default function ReminderPlanDialog({
  view,
  isSending,
  onDone,
  onClose
}: ReminderPlanDialogProps) {
  const navigate = useNavigate();
  const { locationId } = view.source;
  const planSearch = new URLSearchParams({ bed: view.bedId });
  return (
    <Modal
      isOpen
      onClose={onClose}
      preventClose={isSending}
      title={t('reminderCompletion.plan.title', {
        type: t(reminderTypeKey(view.type)).toLocaleLowerCase('es')
      })}
      footer={
        <>
          <Button
            variant={locationId ? 'neutral' : 'primary'}
            onClick={onDone}
            disabled={isSending}
            aria-busy={isSending || undefined}
          >
            {t('reminderCompletion.plan.done')}
          </Button>
          {locationId && (
            <Button
              variant="primary"
              disabled={isSending}
              onClick={() =>
                void navigate(`/locations/${locationId}/layout?${planSearch}`)
              }
            >
              {t('reminderCompletion.plan.onPlan')}
            </Button>
          )}
        </>
      }
    >
      <p>{t('reminderCompletion.plan.text')}</p>
    </Modal>
  );
}
