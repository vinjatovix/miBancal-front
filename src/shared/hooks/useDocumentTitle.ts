import { useEffect, useRef } from 'react';

export function useDocumentTitle(title: string): void {
  const originalTitleRef = useRef<string | null>(null);

  useEffect(() => {
    originalTitleRef.current ??= document.title;
    document.title = title;

    return () => {
      if (originalTitleRef.current !== null && document.title === title) {
        document.title = originalTitleRef.current;
      }
    };
  }, [title]);
}
