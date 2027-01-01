import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import LayoutGreenhouseLayer from '../../../../src/components/beds/layout/LayoutGreenhouseLayer';
import type { ResolvedGreenhouse } from '../../../../src/components/beds/layout/utils/layoutTypes';

const GREENHOUSES: readonly ResolvedGreenhouse[] = [
  {
    id: 'gh-1',
    name: 'Norte',
    width: 600,
    height: 300,
    position: { x: 100, y: 50 },
    rotation: 90
  }
];

function renderLayer(interactive: boolean) {
  return render(
    <svg>
      <LayoutGreenhouseLayer
        greenhouses={GREENHOUSES}
        interactive={interactive}
        selectedId={null}
        conflictingIds={[]}
      />
    </svg>
  );
}

describe('LayoutGreenhouseLayer', () => {
  it('draws each placed greenhouse inside the Invernaderos layer with its accessible label', () => {
    renderLayer(false);

    const layer = screen.getByRole('graphics-object', { name: 'Invernaderos' });
    expect(
      within(layer).getByRole('button', {
        name: 'Invernadero Norte, 600 × 300 cm'
      })
    ).toBeInTheDocument();
  });

  it('draws the outline rotated around the origin corner', () => {
    const { container } = renderLayer(false);

    const interior = container.querySelector('.layout-greenhouse__interior');
    const points = (interior?.getAttribute('points') ?? '')
      .split(' ')
      .map((pair) => pair.split(',').map((value) => Math.round(Number(value))));
    expect(points).toEqual([
      [100, 50],
      [100, 650],
      [-200, 650],
      [-200, 50]
    ]);
  });

  it('draws the floor pattern between the interior and the wall', () => {
    const { container } = render(
      <svg>
        <LayoutGreenhouseLayer
          greenhouses={GREENHOUSES}
          interactive={false}
          selectedId={null}
          conflictingIds={[]}
          floorFill="url(#dots)"
        />
      </svg>
    );

    const interior = container.querySelector('.layout-greenhouse__interior');
    const floor = interior?.nextElementSibling;
    expect(floor).toHaveAttribute('fill', 'url(#dots)');
    expect(floor).toHaveAttribute(
      'points',
      interior?.getAttribute('points') ?? 'missing'
    );
    expect(floor?.nextElementSibling).toHaveClass('layout-greenhouse__wall');
  });

  it('draws no floor pattern without one', () => {
    const { container } = renderLayer(false);

    expect(container.querySelector('polygon[fill]')).toBeNull();
    expect(
      container.querySelector('.layout-greenhouse__interior')
        ?.nextElementSibling
    ).toHaveClass('layout-greenhouse__wall');
  });

  it('draws the floor pattern only in greenhouses without a conflict', () => {
    const { container } = render(
      <svg>
        <LayoutGreenhouseLayer
          greenhouses={[
            ...GREENHOUSES,
            { ...GREENHOUSES[0], id: 'gh-2', name: 'Sur' }
          ]}
          interactive={false}
          selectedId={null}
          conflictingIds={['gh-2']}
          floorFill="url(#dots)"
        />
      </svg>
    );

    const withFloor = Array.from(
      container.querySelectorAll('polygon[fill="url(#dots)"]'),
      (floor) =>
        floor
          .closest('[data-greenhouse-id]')
          ?.getAttribute('data-greenhouse-id')
    );
    expect(withFloor).toEqual(['gh-1']);
  });

  it('keeps the read layer inert', () => {
    const { container } = renderLayer(false);

    const label = screen.getByRole('button', {
      name: 'Invernadero Norte, 600 × 300 cm'
    });
    expect(label).not.toHaveAttribute('tabindex');
    expect(
      container.querySelector('.layout-greenhouses--inert')
    ).not.toBeNull();
  });

  it.each([
    [true, 'Arrastra la pared o la etiqueta para mover el invernadero.'],
    [false, null]
  ])(
    'with interactive=%s the wall grip explains how to drag: %s',
    (interactive, hint) => {
      const { container } = renderLayer(interactive);

      const grip = container.querySelector('.layout-greenhouse__wall-hit');
      expect(grip).not.toBeNull();
      expect(grip?.querySelector('title')?.textContent ?? null).toBe(hint);
    }
  );

  it('draws nothing for an empty list', () => {
    render(
      <svg>
        <LayoutGreenhouseLayer
          greenhouses={[]}
          interactive={false}
          selectedId={null}
          conflictingIds={[]}
        />
      </svg>
    );

    expect(screen.queryByRole('button')).toBeNull();
  });

  describe('in position mode', () => {
    const NAME = 'Invernadero Norte, 600 × 300 cm';

    function renderInteractive(
      props: Partial<Parameters<typeof LayoutGreenhouseLayer>[0]> = {}
    ) {
      const handlers = {
        onSelect: vi.fn(),
        onRotate: vi.fn(),
        onDragStart: vi.fn(),
        onDragMove: vi.fn(),
        onDragEnd: vi.fn()
      };
      const view = render(
        <svg>
          <LayoutGreenhouseLayer
            greenhouses={GREENHOUSES}
            interactive
            selectedId={null}
            conflictingIds={[]}
            {...handlers}
            {...props}
          />
        </svg>
      );
      return { ...view, ...handlers };
    }

    it('gives the label a grab area of at least 44 px', () => {
      renderInteractive({ pxPerCm: 0.5 });
      const label = screen.getByRole('button', { name: NAME });
      const area = label.querySelector('rect');

      expect(Number(area?.getAttribute('width'))).toBeGreaterThanOrEqual(88);
      expect(Number(area?.getAttribute('height'))).toBeGreaterThanOrEqual(88);
    });

    it('keeps the grab area finite before the canvas is measured', () => {
      renderInteractive({ pxPerCm: 0 });
      const area = screen
        .getByRole('button', { name: NAME })
        .querySelector('rect');

      expect(Number.isFinite(Number(area?.getAttribute('width')))).toBe(true);
    });

    it('clips the name to the width of the greenhouse', () => {
      const { container } = renderInteractive({
        greenhouses: [{ ...GREENHOUSES[0]!, width: 5 }]
      });
      const text = container.querySelector('.layout-greenhouse__label text');
      const clipId = /url\(#(.+)\)/.exec(
        text?.getAttribute('clip-path') ?? ''
      )?.[1];
      const clip = container.querySelector(`clipPath[id="${clipId}"] rect`);

      expect(clip).not.toBeNull();
      expect(clip).toHaveAttribute('width', '0');
    });

    it('makes the label focusable and reports whether it is selected', () => {
      const { rerender } = renderInteractive();
      const label = screen.getByRole('button', { name: NAME });
      expect(label).toHaveAttribute('tabindex', '0');
      expect(label).toHaveAttribute('aria-pressed', 'false');

      rerender(
        <svg>
          <LayoutGreenhouseLayer
            greenhouses={GREENHOUSES}
            interactive
            selectedId="gh-1"
            conflictingIds={[]}
          />
        </svg>
      );
      expect(screen.getByRole('button', { name: NAME })).toHaveAttribute(
        'aria-pressed',
        'true'
      );
    });

    it.each(['Enter', ' '])('selects with the %j key', (key) => {
      const { onSelect } = renderInteractive();
      fireEvent.keyDown(screen.getByRole('button', { name: NAME }), { key });
      expect(onSelect).toHaveBeenCalledWith('gh-1');
    });

    it.each([
      ['r', 90],
      ['R', 90],
      ['[', -1],
      [']', 1]
    ])('rotates with the %s key', (key, delta) => {
      const { onRotate } = renderInteractive();
      fireEvent.keyDown(screen.getByRole('button', { name: NAME }), { key });
      expect(onRotate).toHaveBeenCalledExactlyOnceWith('gh-1', delta);
    });

    it('does not let a rotation key reach the global shortcuts', () => {
      renderInteractive();
      const global = vi.fn();
      window.addEventListener('keydown', global);
      fireEvent.keyDown(screen.getByRole('button', { name: NAME }), {
        key: 'r'
      });
      window.removeEventListener('keydown', global);
      expect(global).not.toHaveBeenCalled();
    });

    it('marks selected and conflicting greenhouses', () => {
      const { container } = renderInteractive({
        selectedId: 'gh-1',
        conflictingIds: ['gh-1']
      });
      const group = container.querySelector('[data-greenhouse-id="gh-1"]');
      expect(group).toHaveClass('layout-greenhouse--selected');
      expect(group).toHaveClass('layout-greenhouse--conflict');
    });

    it('starts a drag from the wall but not from the interior', () => {
      const { container, onSelect, onDragStart } = renderInteractive();
      const interior = container.querySelector('.layout-greenhouse__interior');
      const wall = container.querySelector('.layout-greenhouse__wall-hit');
      if (!interior || !wall) throw new Error('greenhouse not drawn');

      fireEvent.pointerDown(interior, { clientX: 0, clientY: 0 });
      expect(onSelect).not.toHaveBeenCalled();

      fireEvent.pointerDown(wall, {
        clientX: 0,
        clientY: 0,
        pointerType: 'mouse'
      });
      fireEvent.pointerMove(wall, {
        clientX: 30,
        clientY: 0,
        pointerType: 'mouse'
      });
      expect(onSelect).toHaveBeenCalledWith('gh-1');
      expect(onDragStart).toHaveBeenCalledWith('gh-1', 'mouse');
    });
  });

  it('stays inert when the layer is not interactive', () => {
    const onSelect = vi.fn();
    const { container } = render(
      <svg>
        <LayoutGreenhouseLayer
          greenhouses={GREENHOUSES}
          interactive={false}
          selectedId={null}
          conflictingIds={[]}
          onSelect={onSelect}
        />
      </svg>
    );
    const wall = container.querySelector('.layout-greenhouse__wall-hit');
    if (!wall) throw new Error('greenhouse not drawn');

    fireEvent.pointerDown(wall, { clientX: 0, clientY: 0 });
    fireEvent.keyDown(
      screen.getByRole('button', { name: 'Invernadero Norte, 600 × 300 cm' }),
      { key: 'Enter' }
    );

    expect(onSelect).not.toHaveBeenCalled();
  });
});
