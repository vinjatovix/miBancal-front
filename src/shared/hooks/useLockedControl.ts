import {
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FocusEvent
} from 'react';

import { useIsControlLocked } from './controlLock';

export type LockableControlProps = Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | 'aria-disabled'
  | 'disabled'
  | 'draggable'
  | 'onBlur'
  | 'onClick'
  | 'onDragStart'
  | 'onFocus'
  | 'onKeyDown'
>;

const INERT: LockableControlProps = {
  'aria-disabled': true,
  disabled: false,
  draggable: false,
  onClick: undefined,
  onDragStart: undefined,
  onKeyDown: undefined
};

export function useLockedControl<Props extends LockableControlProps>(
  props: Props,
  isBlocked = false
): Props {
  const isLocked = useIsControlLocked() || (isBlocked && !props.disabled);
  const focusedRef = useRef<HTMLButtonElement | null>(null);
  const [keepsFocus, setKeepsFocus] = useState(isLocked);
  if (isLocked && !keepsFocus) setKeepsFocus(true);

  useLayoutEffect(() => {
    if (!isLocked && !focusedRef.current) setKeepsFocus(false);
  }, [isLocked]);

  const isInert = isLocked || (keepsFocus && props.disabled === true);

  return {
    ...props,
    ...(isInert && INERT),
    onFocus: (event: FocusEvent<HTMLButtonElement>) => {
      focusedRef.current = event.currentTarget;
      props.onFocus?.(event);
    },
    onBlur: (event: FocusEvent<HTMLButtonElement>) => {
      focusedRef.current = null;
      if (keepsFocus && !isLocked) setKeepsFocus(false);
      props.onBlur?.(event);
    }
  };
}
