import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject
} from 'react';

import useMediaQuery from '../../../../../shared/hooks/useMediaQuery';
import { isModalDialogOpen } from '../../../../../shared/utils/modalDialog';

export interface CropDetailsPanel {
  readonly isOpen: boolean;
  readonly isSheet: boolean;
  readonly countButtonRef: RefObject<HTMLButtonElement | null>;
  readonly open: () => void;
  readonly close: () => void;
}

export function useCropDetailsPanel(
  isMobile: boolean,
  hasSelection: boolean
): CropDetailsPanel {
  const isLandscape = useMediaQuery('(orientation: landscape)');
  const countButtonRef = useRef<HTMLButtonElement>(null);
  const [isRequested, setIsRequested] = useState(false);
  const isOpen = isMobile && hasSelection && isRequested;
  if (isRequested && !isOpen) setIsRequested(false);

  const wasOpen = useRef(false);
  useEffect(() => {
    if (wasOpen.current && !isOpen && !isModalDialogOpen()) {
      countButtonRef.current?.focus();
    }
    wasOpen.current = isOpen;
  }, [isOpen]);

  return {
    isOpen,
    isSheet: isMobile && !isLandscape,
    countButtonRef,
    open: useCallback(() => setIsRequested(true), []),
    close: useCallback(() => setIsRequested(false), [])
  };
}
