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
import {
  LAYOUT_SHORTCUT_IDS,
  type LayoutShortcutId
} from '../../../../components/beds/layout/shortcuts/shortcutVocabulary';
import { t } from '../../../../i18n/core/t';
import Button from '../../../../shared/components/Button/Button';
import Icon from '../../../../shared/components/Icon/Icon';
import { useSharedLocationId } from '../hooks/sharedLocation';

import './layoutKeyboardHelp.css';

const OWNER_ONLY_SHORTCUTS: ReadonlySet<LayoutShortcutId> = new Set([
  LAYOUT_SHORTCUT_IDS.createReminder,
  LAYOUT_SHORTCUT_IDS.bedAnomalies,
  LAYOUT_SHORTCUT_IDS.readAnomalies
]);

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
                  {label}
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
  const hiddenShortcuts =
    useSharedLocationId() === undefined ? undefined : OWNER_ONLY_SHORTCUTS;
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

            <div className="layout-keyboard-help__groups">
              {shortcutsByGroup(hiddenShortcuts).map((section) => (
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
