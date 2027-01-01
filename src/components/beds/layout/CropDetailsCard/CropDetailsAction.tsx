import {
  useLayoutEffect,
  useRef,
  type JSX,
  type ReactNode,
  type RefObject
} from 'react';

interface CropDetailsActionProps {
  readonly titleRef: RefObject<HTMLElement | null>;
  readonly children: ReactNode;
}

export default function CropDetailsAction({
  titleRef,
  children
}: CropDetailsActionProps): JSX.Element {
  const focusedElement = useRef<Element | null>(null);

  useLayoutEffect(() => {
    if (!focusedElement.current || focusedElement.current.isConnected) return;
    focusedElement.current = null;
    titleRef.current?.focus();
  });

  return (
    <div
      hidden={!children}
      onFocus={({ target }) => {
        focusedElement.current = target;
      }}
      onBlur={() => {
        focusedElement.current = null;
      }}
    >
      {children}
    </div>
  );
}
