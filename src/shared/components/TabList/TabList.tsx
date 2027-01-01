import {
  useImperativeHandle,
  useRef,
  type JSX,
  type KeyboardEvent,
  type ReactNode,
  type Ref
} from 'react';

import Icon from '../Icon/Icon';
import type { IconName } from '../Icon/iconPaths';

import './tabList.css';

export interface TabItem<Key extends string> {
  readonly key: Key;
  readonly content: ReactNode;
  readonly icon?: IconName;
}

export interface TabListProps<Key extends string> {
  readonly label: string;
  readonly tabs: readonly TabItem<Key>[];
  readonly selected: Key;
  readonly onChange: (tab: Key) => void;
  readonly tabId: (tab: Key) => string;
  readonly panelId: (tab: Key) => string;
  readonly selectedTabRef?: Ref<HTMLButtonElement | null>;
  readonly className?: string;
}

const STEPS: ReadonlyMap<string, number> = new Map([
  ['ArrowRight', 1],
  ['ArrowDown', 1],
  ['ArrowLeft', -1],
  ['ArrowUp', -1]
]);

export default function TabList<Key extends string>({
  label,
  tabs,
  selected,
  onChange,
  tabId,
  panelId,
  selectedTabRef,
  className
}: TabListProps<Key>): JSX.Element {
  const refs = useRef<Map<Key, HTMLButtonElement>>(new Map());
  useImperativeHandle<HTMLButtonElement | null, HTMLButtonElement | null>(
    selectedTabRef,
    () => refs.current.get(selected) ?? null,
    [selected]
  );

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ): void => {
    const step = STEPS.get(event.key);
    if (step === undefined) return;
    event.preventDefault();
    const next = tabs[(index + step + tabs.length) % tabs.length].key;
    onChange(next);
    refs.current.get(next)?.focus();
  };

  return (
    <div
      className={className ? `tab-list ${className}` : 'tab-list'}
      role="tablist"
      aria-label={label}
    >
      {tabs.map(({ key, content, icon }, index) => {
        const isSelected = key === selected;
        return (
          <button
            key={key}
            ref={(element) => {
              if (element) refs.current.set(key, element);
              else refs.current.delete(key);
            }}
            type="button"
            role="tab"
            id={tabId(key)}
            aria-selected={isSelected}
            aria-controls={panelId(key)}
            tabIndex={isSelected ? 0 : -1}
            className={
              isSelected ? 'tab-list__tab is-selected' : 'tab-list__tab'
            }
            onClick={() => onChange(key)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {icon && <Icon name={icon} decorative />}
            {content}
          </button>
        );
      })}
    </div>
  );
}
