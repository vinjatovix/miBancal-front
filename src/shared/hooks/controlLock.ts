import { createContext, useContext } from 'react';

export const ControlLockContext = createContext(false);

export function useIsControlLocked(): boolean {
  return useContext(ControlLockContext);
}
