import { useEffect, useState } from 'react';

import { Loader } from '../../../../shared/components/Loader/Loader';

const LOADER_DELAY_MS = 400;

export default function AgendaLoader() {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), LOADER_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  return isVisible ? <Loader /> : null;
}
