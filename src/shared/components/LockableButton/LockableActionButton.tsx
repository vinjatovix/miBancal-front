import type { JSX } from 'react';

import { useLockedControl } from '../../hooks/useLockedControl';
import Button, { type ButtonAsButtonProps } from '../Button/Button';

type LockableActionButtonProps = Readonly<
  ButtonAsButtonProps & { isBlocked?: boolean }
>;

export default function LockableActionButton({
  isBlocked,
  ...props
}: LockableActionButtonProps): JSX.Element {
  return <Button {...useLockedControl(props, isBlocked)} />;
}
