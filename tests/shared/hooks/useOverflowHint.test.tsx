import { fireEvent, render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { useOverflowHint } from '../../../src/shared/hooks/useOverflowHint';

interface ScrollMetrics {
  readonly scrollTop: number;
  readonly clientHeight: number;
  readonly scrollHeight: number;
}

function setMetrics(element: HTMLElement, metrics: ScrollMetrics): void {
  for (const [key, value] of Object.entries(metrics)) {
    Object.defineProperty(element, key, { configurable: true, value });
  }
}

function Probe({ metrics }: { readonly metrics: ScrollMetrics }) {
  const ref = useRef<HTMLDivElement>(null);
  const hasMore = useOverflowHint(ref);
  return (
    <div
      data-testid="region"
      data-has-more={String(hasMore)}
      ref={(node) => {
        if (node) setMetrics(node, metrics);
        ref.current = node;
      }}
    />
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useOverflowHint', () => {
  it('reports more content while the end of the region is not visible', () => {
    render(
      <Probe metrics={{ scrollTop: 0, clientHeight: 200, scrollHeight: 500 }} />
    );

    expect(screen.getByTestId('region')).toHaveAttribute(
      'data-has-more',
      'true'
    );
  });

  it('reports no more content when the region is scrolled to the end', () => {
    render(
      <Probe
        metrics={{ scrollTop: 300, clientHeight: 200, scrollHeight: 500 }}
      />
    );

    expect(screen.getByTestId('region')).toHaveAttribute(
      'data-has-more',
      'false'
    );
  });

  it('recomputes on scroll', () => {
    render(
      <Probe metrics={{ scrollTop: 0, clientHeight: 200, scrollHeight: 500 }} />
    );
    const region = screen.getByTestId('region');

    setMetrics(region, {
      scrollTop: 299.5,
      clientHeight: 200,
      scrollHeight: 500
    });
    fireEvent.scroll(region);

    expect(region).toHaveAttribute('data-has-more', 'false');
  });

  it('computes on mount without ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);

    expect(() =>
      render(
        <Probe
          metrics={{ scrollTop: 0, clientHeight: 200, scrollHeight: 500 }}
        />
      )
    ).not.toThrow();
    expect(screen.getByTestId('region')).toHaveAttribute(
      'data-has-more',
      'true'
    );
  });
});
