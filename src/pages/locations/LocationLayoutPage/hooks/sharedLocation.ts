import { createContext, useContext } from 'react';

export interface SharedLocation {
  readonly id: string;
  readonly name: string;
}

export const SharedLocationContext = createContext<SharedLocation | null>(null);

export function useSharedLocation(): SharedLocation | null {
  return useContext(SharedLocationContext);
}

export function useSharedLocationId(): string | undefined {
  return useSharedLocation()?.id;
}
