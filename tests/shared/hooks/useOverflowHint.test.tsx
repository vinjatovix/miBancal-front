import {
  act,
  fireEvent,
  render,
  screen,
  waitFor
} from '@testing-library/react';
import { useRef, type ReactNode } from 'react';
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

interface ProbeProps {
  readonly metrics: ScrollMetrics;
  readonly children?: ReactNode;
}

function Probe({ metrics, children }: ProbeProps) {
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
    >
      {children}
    </div>
  );
}

function GrowingProbe({ metrics }: { readonly metrics: ScrollMetrics }) {
  return (
    <Probe metrics={metrics}>
      <p data-testid="content" />
    </Probe>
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

  it('recomputes when the content grows but the region does not', () => {
    const observed = new Map<Element, () => void>();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        readonly notify: () => void;
        constructor(notify: () => void) {
          this.notify = notify;
        }
        observe(element: Element) {
          observed.set(element, this.notify);
        }
        disconnect() {
          observed.clear();
        }
      }
    );
    render(
      <GrowingProbe
        metrics={{ scrollTop: 0, clientHeight: 200, scrollHeight: 200 }}
      />
    );
    const region = screen.getByTestId('region');
    expect(region).toHaveAttribute('data-has-more', 'false');

    setMetrics(region, { scrollTop: 0, clientHeight: 200, scrollHeight: 500 });
    act(() => observed.get(screen.getByTestId('content'))?.());

    expect(region).toHaveAttribute('data-has-more', 'true');
  });

  it('recomputes when the region receives another block', async () => {
    render(
      <Probe metrics={{ scrollTop: 0, clientHeight: 200, scrollHeight: 200 }} />
    );
    const region = screen.getByTestId('region');

    setMetrics(region, { scrollTop: 0, clientHeight: 200, scrollHeight: 500 });
    region.append(document.createElement('p'));

    await waitFor(() =>
      expect(region).toHaveAttribute('data-has-more', 'true')
    );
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
