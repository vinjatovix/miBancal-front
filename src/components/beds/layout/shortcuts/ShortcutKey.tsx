import type { JSX } from 'react';

import { shortcutLabel } from './shortcutMatching';
import type { LayoutShortcutId } from './shortcutVocabulary';

import './shortcutKey.css';

export interface ShortcutKeyProps {
  readonly id: LayoutShortcutId;
}

export default function ShortcutKey({ id }: ShortcutKeyProps): JSX.Element {
  return (
    <kbd className="shortcut-key" aria-hidden="true">
      {shortcutLabel(id)}
    </kbd>
  );
}
