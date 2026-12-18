import {
  useEffect,
  useId,
  useRef,
  type ReactElement,
  type ReactNode
} from 'react';

import { t } from '../../../i18n/core/t';
import type { I18nKey } from '../../../i18n/core/types';
import Button from '../../../shared/components/Button/Button';
import { useFocusTrap } from '../../../shared/hooks/useFocusTrap';

import './bedFormPanel.css';

export interface BedFormPanelProps {
  readonly titleKey: I18nKey;
  readonly helpKey?: I18nKey;
  readonly closeLabelKey: I18nKey;
  readonly onClose: () => void;
  readonly children: ReactNode;
  readonly footer?: ReactNode;
}

export default function BedFormPanel({
  titleKey,
  helpKey,
  closeLabelKey,
  onClose,
  children,
  footer
}: BedFormPanelProps): ReactElement {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const helpId = useId();

  useFocusTrap(true, dialogRef);

  useEffect(() => {
    const firstInteractive = dialogRef.current?.querySelector<HTMLElement>(
      'input, select, textarea'
    );
    firstInteractive?.focus();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      open
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={helpKey ? helpId : undefined}
      className="bed-create-drawer__dialog"
    >
      <header className="bed-create-drawer__header">
        <div className="bed-create-drawer__title-group">
          <h2 id={titleId} className="bed-create-drawer__title">
            {t(titleKey)}
          </h2>
          {helpKey ? (
            <p id={helpId} className="bed-create-drawer__subtitle">
              {t(helpKey)}
            </p>
          ) : null}
        </div>
        <Button
          variant="neutral"
          size="sm"
          icon="close"
          aria-label={t(closeLabelKey)}
          onClick={onClose}
        />
      </header>
      {children}
      {footer ? (
        <footer className="bed-create-drawer__footer">{footer}</footer>
      ) : null}
    </dialog>
  );
}
