import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LAYOUT_MODES } from '../../../../../src/components/beds/layout/utils/layoutTypes';
import LayoutGestureHints from '../../../../../src/pages/locations/LocationLayoutPage/components/LayoutGestureHints';
import { PLANTING_TOOLS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';

describe('LayoutGestureHints', () => {
  it('shows the read-mode hint when inspecting the plan', () => {
    render(
      <LayoutGestureHints
        mode={LAYOUT_MODES.read}
        toolMode={PLANTING_TOOLS.brush}
        onOpenHelp={vi.fn()}
      />
    );
    expect(
      screen.getByText('Pellizca para ampliar • Arrastra para mover el plano')
    ).toBeInTheDocument();
  });

  it('shows the position-mode hint when arranging beds', () => {
    render(
      <LayoutGestureHints
        mode={LAYOUT_MODES.position}
        toolMode={PLANTING_TOOLS.brush}
        onOpenHelp={vi.fn()}
      />
    );
    expect(
      screen.getByText(
        'Toca para seleccionar • Mantén y arrastra para mover un bancal'
      )
    ).toBeInTheDocument();
  });

  it('shows the brush hint while painting plants along a stroke', () => {
    render(
      <LayoutGestureHints
        mode={LAYOUT_MODES.plants}
        toolMode={PLANTING_TOOLS.brush}
        onOpenHelp={vi.fn()}
      />
    );
    expect(
      screen.getByText('Arrastra para sembrar siguiendo el trazo')
    ).toBeInTheDocument();
  });

  it('shows the marquee hint while selecting groups', () => {
    render(
      <LayoutGestureHints
        mode={LAYOUT_MODES.plants}
        toolMode={PLANTING_TOOLS.select}
        onOpenHelp={vi.fn()}
      />
    );
    expect(
      screen.getByText(
        'Toca para elegir • Arrastra en vacío para marcar un grupo'
      )
    ).toBeInTheDocument();
  });

  it('opens the gesture cheat sheet from the help button', async () => {
    const user = userEvent.setup();
    const onOpenHelp = vi.fn();
    render(
      <LayoutGestureHints
        mode={LAYOUT_MODES.plants}
        toolMode={PLANTING_TOOLS.brush}
        onOpenHelp={onOpenHelp}
      />
    );
    await user.click(screen.getByRole('button', { name: 'Ayuda de gestos' }));
    expect(onOpenHelp).toHaveBeenCalledTimes(1);
  });
});
