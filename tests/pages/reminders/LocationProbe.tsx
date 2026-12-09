import { useEffect } from 'react';
import {
  useLocation,
  useNavigationType,
  type NavigationType
} from 'react-router-dom';

export interface LocationProbeProps {
  readonly onLocation: (search: string, navigationType: NavigationType) => void;
}

export default function LocationProbe({ onLocation }: LocationProbeProps) {
  const { search } = useLocation();
  const navigationType = useNavigationType();
  useEffect(() => {
    onLocation(search, navigationType);
  }, [onLocation, search, navigationType]);
  return null;
}
