import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';

export interface LogFieldLoadErrorProps {
  readonly text: string;
  readonly onRetry: () => void;
}

export default function LogFieldLoadError({
  text,
  onRetry
}: LogFieldLoadErrorProps) {
  return (
    <div className="log-form__load-error">
      <p className="log-form__load-error-text">{text}</p>
      <Button variant="secondary" size="sm" onClick={onRetry}>
        {t('cultivationLog.loadErrors.retry')}
      </Button>
    </div>
  );
}
