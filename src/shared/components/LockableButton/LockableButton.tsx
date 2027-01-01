import type { ButtonHTMLAttributes, JSX, Ref } from 'react';

import { useLockedControl } from '../../hooks/useLockedControl';

type LockableButtonProps = Readonly<
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> & {
    ref?: Ref<HTMLButtonElement>;
  }
>;

export default function LockableButton(
  props: LockableButtonProps
): JSX.Element {
  return <button {...useLockedControl(props)} type="button" />;
}
