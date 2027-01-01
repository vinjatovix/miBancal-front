import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type JSX
} from 'react';

import LayoutGlyph from '../../../../components/beds/layout/LayoutGlyph';
import {
  shortcutLabels,
  shortcutsByGroup,
  type ShortcutSection
} from '../../../../components/beds/layout/shortcuts/shortcutMatching';
import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Icon from '../../../../shared/components/Icon/Icon';

import './layoutKeyboardHelp.css';

function KeyLabel({ label }: { readonly label: string }): JSX.Element {
  const symbol = t('layout_shortcuts.keys.command');
  if (!label.startsWith(symbol)) return <>{label}</>;
  return (
    <>
      <span aria-hidden="true">{symbol}</span>
      <span className="sr-only">
        {t('layout_shortcuts.keys.command_spoken')}
      </span>
      {label.slice(symbol.length)}
    </>
  );
}

function ShortcutGroupList({
  labelKey,
  shortcuts
}: ShortcutSection): JSX.Element {
  const titleId = useId();
  return (
    <section className="layout-keyboard-help__group">
      <h4 id={titleId} className="layout-keyboard-help__group-title">
        {t(labelKey)}
      </h4>
      <ul className="layout-keyboard-help__list" aria-labelledby={titleId}>
        {shortcuts.map((shortcut) => (
          <li key={shortcut.id} className="layout-keyboard-help__item">
            <span>{t(shortcut.labelKey)}</span>
            <span className="layout-keyboard-help__keys">
              {shortcutLabels(shortcut.id).map((label) => (
                <kbd key={label} className="layout-keyboard-help__key">
                  <KeyLabel label={label} />
                </kbd>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function LayoutKeyboardHelp(): JSX.Element {
  const [isOpen, setIsOpen] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const handleOpen = useCallback(() => setIsOpen(true), []);
  const handleClose = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent): void => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleClose]);

  return (
    <div className="layout-keyboard-help">
      <button
        type="button"
        className="layout-keyboard-help__trigger"
        aria-label={t('bed.layout.shortcuts_button')}
        title={t('bed.layout.shortcuts_button')}
        onClick={handleOpen}
      >
        <LayoutGlyph name="info" />
      </button>

      {isOpen && (
        <div className="layout-keyboard-help__backdrop">
          <button
            type="button"
            className="layout-keyboard-help__backdrop-button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={handleClose}
          />
          <dialog
            ref={dialogRef}
            className="layout-keyboard-help__dialog"
            open
            aria-modal="true"
            aria-label={t('bed.layout.shortcuts_title')}
          >
            <div className="layout-keyboard-help__header">
              <h3 className="layout-keyboard-help__title">
                {t('bed.layout.shortcuts_title')}
              </h3>
              <Button
                variant="neutral"
                size="sm"
                aria-label={t('bed.layout.shortcuts_close')}
                onClick={handleClose}
              >
                <Icon name="close" decorative />
              </Button>
            </div>

            <p className="layout-keyboard-help__gestures">
              {t('layout_shortcuts.gestures')}
            </p>

            <div className="layout-keyboard-help__groups">
              {shortcutsByGroup().map((section) => (
                <ShortcutGroupList key={section.group} {...section} />
              ))}
            </div>

            <div className="layout-keyboard-help__footer">
              <Button variant="secondary" size="sm" onClick={handleClose}>
                {t('bed.layout.shortcuts_close')}
              </Button>
            </div>
          </dialog>
        </div>
      )}
    </div>
  );
}
