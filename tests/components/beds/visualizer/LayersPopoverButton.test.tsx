import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import LayersPopoverButton from '../../../../src/components/beds/visualizer/LayersPopoverButton';
import { DEFAULT_ACTIVE_GRID_LAYERS } from '../../../../src/components/beds/visualizer/utils/bedGridConfig';

function renderLayers(): void {
  render(
    <>
      <LayersPopoverButton
        showNames
        onToggleNames={vi.fn()}
        showDimensions
        onToggleDimensions={vi.fn()}
        showPlants
        onTogglePlants={vi.fn()}
        showCardinalOrientation
        onToggleCardinalOrientation={vi.fn()}
        showGrids
        onToggleGrids={vi.fn()}
        activeGridLayers={DEFAULT_ACTIVE_GRID_LAYERS}
        onToggleGridLayer={vi.fn()}
      />
      <input aria-label="Buscar" />
    </>
  );
}

const trigger = () => screen.getByRole('button', { name: 'Capas' });
const popover = () => screen.queryByRole('dialog', { name: 'Capas visibles' });

describe('LayersPopoverButton with the keyboard', () => {
  it('moves the focus to the first switch when it opens with Enter', async () => {
    const user = userEvent.setup();
    renderLayers();
    trigger().focus();

    await user.keyboard('{Enter}');

    expect(
      screen.getByRole('switch', { name: 'Nombres de bancales' })
    ).toHaveFocus();
  });

  it('keeps the focus on its button when it opens with the mouse', async () => {
    const user = userEvent.setup();
    renderLayers();

    await user.click(trigger());

    expect(popover()).toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it.each([
    ['a switch', () => screen.getByRole('switch', { name: 'Líneas de cota' })],
    ['the page', () => document.body]
  ])('closes on L with the focus on %s', async (_place, target) => {
    const user = userEvent.setup();
    renderLayers();
    await user.click(trigger());
    trigger().blur();

    expect(fireEvent.keyDown(target(), { key: 'l' })).toBe(false);

    expect(popover()).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it.each([{ repeat: true }, { ctrlKey: true }, { metaKey: true }])(
    'stays open on L with %o',
    async (init) => {
      const user = userEvent.setup();
      renderLayers();
      await user.click(trigger());

      fireEvent.keyDown(document.body, { key: 'l', ...init });

      expect(popover()).toBeInTheDocument();
    }
  );

  it('leaves the letter to a text field', async () => {
    const user = userEvent.setup();
    renderLayers();
    await user.click(trigger());
    const field = screen.getByRole('textbox', { name: 'Buscar' });
    field.focus();

    await user.keyboard('l');

    expect(field).toHaveValue('l');
    expect(popover()).toBeInTheDocument();
  });

  it('stays open on L behind another dialog', async () => {
    const user = userEvent.setup();
    renderLayers();
    await user.click(trigger());
    const dialog = document.createElement('div');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);

    fireEvent.keyDown(dialog, { key: 'l' });
    dialog.remove();

    expect(popover()).toBeInTheDocument();
  });

  it('does not take the letter while it is closed', () => {
    renderLayers();
    trigger().focus();

    expect(fireEvent.keyDown(trigger(), { key: 'l' })).toBe(true);

    expect(popover()).toBeNull();
  });
});

describe('LayersPopoverButton', () => {
  it('renders trigger button with aria-haspopup and aria-expanded false by default', () => {
    render(
      <LayersPopoverButton
        showNames={true}
        onToggleNames={vi.fn()}
        showDimensions={true}
        onToggleDimensions={vi.fn()}
        showPlants={true}
        onTogglePlants={vi.fn()}
        showCardinalOrientation={true}
        onToggleCardinalOrientation={vi.fn()}
        showGrids={true}
        onToggleGrids={vi.fn()}
        activeGridLayers={{
          sfg: false,
          intermediate: false,
          decimeters: false,
          fine: false
        }}
        onToggleGridLayer={vi.fn()}
      />
    );

    const button = screen.getByRole('button', { name: 'Capas' });
    expect(button).toBeInTheDocument();
    expect(button).toHaveAttribute('aria-haspopup', 'dialog');
    expect(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('opens popover dialog when trigger button is clicked', async () => {
    const user = userEvent.setup();

    render(
      <LayersPopoverButton
        showNames={true}
        onToggleNames={vi.fn()}
        showDimensions={true}
        onToggleDimensions={vi.fn()}
        showPlants={true}
        onTogglePlants={vi.fn()}
        showCardinalOrientation={true}
        onToggleCardinalOrientation={vi.fn()}
        showGrids={true}
        onToggleGrids={vi.fn()}
        activeGridLayers={{
          sfg: false,
          intermediate: false,
          decimeters: false,
          fine: false
        }}
        onToggleGridLayer={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Capas' }));

    expect(
      screen.getByRole('dialog', { name: 'Capas visibles' })
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Capas' })).toHaveAttribute(
      'aria-expanded',
      'true'
    );
  });

  it('displays five layer toggle switches in popover', async () => {
    const user = userEvent.setup();

    render(
      <LayersPopoverButton
        showNames={true}
        onToggleNames={vi.fn()}
        showDimensions={true}
        onToggleDimensions={vi.fn()}
        showPlants={true}
        onTogglePlants={vi.fn()}
        showCardinalOrientation={true}
        onToggleCardinalOrientation={vi.fn()}
        showGrids={false}
        onToggleGrids={vi.fn()}
        activeGridLayers={{
          sfg: false,
          intermediate: false,
          decimeters: false,
          fine: false
        }}
        onToggleGridLayer={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Capas' }));

    expect(
      screen.getByRole('switch', { name: 'Nombres de bancales' })
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('switch', { name: 'Líneas de cota' })
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('switch', { name: 'Plantas sembradas' })
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('switch', { name: 'Orientación cardinal' })
    ).toHaveAttribute('aria-checked', 'true');
    expect(
      screen.getByRole('switch', { name: 'Cuadrículas agronómicas' })
    ).toHaveAttribute('aria-checked', 'false');
  });

  it('invokes layer toggle callback when clicking a switch without closing popover', async () => {
    const user = userEvent.setup();
    const onToggleCardinal = vi.fn();

    render(
      <LayersPopoverButton
        showNames={true}
        onToggleNames={vi.fn()}
        showDimensions={true}
        onToggleDimensions={vi.fn()}
        showPlants={true}
        onTogglePlants={vi.fn()}
        showCardinalOrientation={true}
        onToggleCardinalOrientation={onToggleCardinal}
        showGrids={true}
        onToggleGrids={vi.fn()}
        activeGridLayers={{
          sfg: false,
          intermediate: false,
          decimeters: false,
          fine: false
        }}
        onToggleGridLayer={vi.fn()}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Capas' }));
    await user.click(
      screen.getByRole('switch', { name: 'Orientación cardinal' })
    );

    expect(onToggleCardinal).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole('dialog', { name: 'Capas visibles' })
    ).toBeInTheDocument();
  });

  it('closes popover on Escape key press and returns focus to button', async () => {
    const user = userEvent.setup();

    render(
      <LayersPopoverButton
        showNames={true}
        onToggleNames={vi.fn()}
        showDimensions={true}
        onToggleDimensions={vi.fn()}
        showPlants={true}
        onTogglePlants={vi.fn()}
        showCardinalOrientation={true}
        onToggleCardinalOrientation={vi.fn()}
        showGrids={true}
        onToggleGrids={vi.fn()}
        activeGridLayers={{
          sfg: false,
          intermediate: false,
          decimeters: false,
          fine: false
        }}
        onToggleGridLayer={vi.fn()}
      />
    );

    const trigger = screen.getByRole('button', { name: 'Capas' });
    await user.click(trigger);
    expect(
      screen.getByRole('dialog', { name: 'Capas visibles' })
    ).toBeInTheDocument();

    await user.keyboard('{Escape}');

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it('renders association layer toggle and detrimental-only filter switches in popover', async () => {
    const user = userEvent.setup();
    const onToggleAssociations = vi.fn();
    const onSelectFilterMode = vi.fn();

    render(
      <LayersPopoverButton
        showNames={true}
        onToggleNames={vi.fn()}
        showDimensions={true}
        onToggleDimensions={vi.fn()}
        showPlants={true}
        onTogglePlants={vi.fn()}
        showCardinalOrientation={true}
        onToggleCardinalOrientation={vi.fn()}
        showGrids={true}
        onToggleGrids={vi.fn()}
        activeGridLayers={{
          sfg: false,
          intermediate: false,
          decimeters: false,
          fine: false
        }}
        onToggleGridLayer={vi.fn()}
        showAssociations={true}
        onToggleAssociations={onToggleAssociations}
        associationFilterMode="all"
        onSelectAssociationFilterMode={onSelectFilterMode}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Capas' }));

    const assocSwitch = screen.getByRole('switch', {
      name: 'Asociaciones biológicas'
    });
    expect(assocSwitch).toBeInTheDocument();
    expect(assocSwitch).toHaveAttribute('aria-checked', 'true');

    await user.click(assocSwitch);
    expect(onToggleAssociations).toHaveBeenCalledTimes(1);

    const filterSwitch = screen.getByRole('switch', {
      name: 'Solo incompatibilidades'
    });
    expect(filterSwitch).toBeInTheDocument();
    expect(filterSwitch).toHaveAttribute('aria-checked', 'false');

    await user.click(filterSwitch);
    expect(onSelectFilterMode).toHaveBeenCalledWith('detrimental_only');
  });
});
