import { useRef, type JSX, type KeyboardEvent } from 'react';

import './weatherSegmentedControl.css';

export interface WeatherSegmentOption<T extends string> {
  readonly value: T;
  readonly label: string;
}

export interface WeatherSegmentedControlProps<T extends string> {
  readonly groupLabel: string;
  readonly value: T;
  readonly options: readonly WeatherSegmentOption<T>[];
  readonly onChange: (value: T) => void;
}

export default function WeatherSegmentedControl<T extends string>({
  groupLabel,
  value,
  options,
  onChange
}: WeatherSegmentedControlProps<T>): JSX.Element {
  const refs = useRef<Map<T, HTMLButtonElement>>(new Map());

  const handleKeyDown = (
    event: KeyboardEvent<HTMLButtonElement>,
    index: number
  ): void => {
    let nextIndex: number;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      nextIndex = (index + 1) % options.length;
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      nextIndex = (index - 1 + options.length) % options.length;
    } else {
      return;
    }
    event.preventDefault();
    const next = options[nextIndex].value;
    onChange(next);
    refs.current.get(next)?.focus();
  };

  return (
    <div
      className="weather-segmented"
      role="radiogroup"
      aria-label={groupLabel}
    >
      {options.map((option, index) => {
        const isActive = option.value === value;
        return (
          <button
            key={option.value}
            ref={(element) => {
              if (element) refs.current.set(option.value, element);
              else refs.current.delete(option.value);
            }}
            type="button"
            role="radio"
            aria-checked={isActive}
            tabIndex={isActive ? 0 : -1}
            className={
              isActive
                ? 'weather-segmented__item is-active'
                : 'weather-segmented__item'
            }
            onClick={() => onChange(option.value)}
            onKeyDown={(event) => handleKeyDown(event, index)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
