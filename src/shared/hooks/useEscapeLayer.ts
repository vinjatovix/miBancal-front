import { useEffect, useLayoutEffect, useRef } from 'react';

import { isRepeatedEscape } from '../utils/isRepeatedEscape';

type EscapeHandler = () => boolean;

interface EscapeLayer {
  readonly current: EscapeHandler;
}

const openLayers: EscapeLayer[] = [];

function handleKeyDown(event: KeyboardEvent): void {
  if (event.key !== 'Escape' || isRepeatedEscape(event)) return;
  const isConsumed = openLayers.toReversed().some((layer) => layer.current());
  if (!isConsumed) return;
  event.preventDefault();
  event.stopImmediatePropagation();
}

function openLayer(layer: EscapeLayer): () => void {
  if (openLayers.length === 0) {
    window.addEventListener('keydown', handleKeyDown, { capture: true });
  }
  openLayers.push(layer);
  return () => {
    openLayers.splice(openLayers.indexOf(layer), 1);
    if (openLayers.length === 0) {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
    }
  };
}

export function useEscapeLayer(isOpen: boolean, onEscape: EscapeHandler): void {
  const handlerRef = useRef(onEscape);
  useLayoutEffect(() => {
    handlerRef.current = onEscape;
  });

  useEffect(() => (isOpen ? openLayer(handlerRef) : undefined), [isOpen]);
}
