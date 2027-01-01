import { fireEvent, render, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { PLANTING_TOOLS } from '../../../../../src/types/PlantInstance/brushSelectionTypes';
import CropRetirementDialog from '../../../../../src/components/beds/layout/CropRetirementDialog';
import {
  LAYOUT_SHORTCUT_IDS,
  SHORTCUT_SCOPES
} from '../../../../../src/components/beds/layout/shortcuts/shortcutVocabulary';
import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../../src/components/beds/layout/utils/layoutTypes';
import { planCropRetirement } from '../../../../../src/components/beds/layout/cropRetirementPlan';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

import { useLocationLayoutShortcuts } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationLayoutShortcuts';
import { useLayoutKeyboardShortcuts } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutKeyboardShortcuts';

describe('useLayoutKeyboardShortcuts', () => {
  it.each([
    ['1', LAYOUT_MODES.read, LAYOUT_MODES.position],
    ['2', LAYOUT_MODES.position, LAYOUT_MODES.read],
    ['3', LAYOUT_MODES.plants, LAYOUT_MODES.read]
  ] as const)(
    'switches to %s mode on key %s',
    (key, expectedMode, currentMode) => {
      const setMode = vi.fn();
      renderHook(() =>
        useLayoutKeyboardShortcuts({
          mode: currentMode,
          setMode
        })
      );

      fireEvent.keyDown(window, { key });

      expect(setMode).toHaveBeenCalledWith(expectedMode);
    }
  );

  it.each([
    ['v', PLANTING_TOOLS.select],
    ['b', PLANTING_TOOLS.brush]
  ] as const)(
    'switches tool to %s on key %s when in plants mode',
    (key, expectedTool) => {
      const setTool = vi.fn();
      renderHook(() =>
        useLayoutKeyboardShortcuts({
          mode: LAYOUT_MODES.plants,
          setMode: vi.fn(),
          setTool
        })
      );

      fireEvent.keyDown(window, { key });

      expect(setTool).toHaveBeenCalledWith(expectedTool);
    }
  );

  it('selects the brush with the individual pattern on key p in plants mode', () => {
    const onSelectIndividualBrush = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.plants,
        setMode: vi.fn(),
        onSelectIndividualBrush
      })
    );

    fireEvent.keyDown(window, { key: 'p' });

    expect(onSelectIndividualBrush).toHaveBeenCalledOnce();
  });

  it('invokes onDeleteSelected on Delete key', () => {
    const onDeleteSelected = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.plants,
        setMode: vi.fn(),
        onDeleteSelected
      })
    );

    fireEvent.keyDown(window, { key: 'Delete' });

    expect(onDeleteSelected).toHaveBeenCalledTimes(1);
  });

  it('invokes onDuplicateSelected on Ctrl+D shortcut', () => {
    const onDuplicateSelected = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.plants,
        setMode: vi.fn(),
        onDuplicateSelected
      })
    );

    fireEvent.keyDown(window, { key: 'd', ctrlKey: true });

    expect(onDuplicateSelected).toHaveBeenCalledTimes(1);
  });

  it('invokes onClearSelection on Escape key', () => {
    const onClearSelection = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.plants,
        setMode: vi.fn(),
        onClearSelection
      })
    );

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(onClearSelection).toHaveBeenCalledTimes(1);
  });

  it('invokes onFitToView on key F', () => {
    const onFitToView = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.read,
        setMode: vi.fn(),
        onFitToView
      })
    );

    fireEvent.keyDown(window, { key: 'f' });

    expect(onFitToView).toHaveBeenCalledTimes(1);
  });

  it('keeps the browser from saving the page while the plan is visible', () => {
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.read,
        setMode: vi.fn(),
        isPlanVisible: true,
        scopes: []
      })
    );

    expect(fireEvent.keyDown(window, { key: 's', ctrlKey: true })).toBe(false);
    expect(fireEvent.keyDown(window, { key: 'd', ctrlKey: true })).toBe(true);
  });

  it('invokes onSave on Ctrl+S when canSave is true', () => {
    const onSave = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.position,
        setMode: vi.fn(),
        onSave,
        canSave: true
      })
    );

    fireEvent.keyDown(window, { key: 's', ctrlKey: true });

    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it('invokes onRotateSelected on key R when in position mode', () => {
    const onRotateSelected = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.position,
        setMode: vi.fn(),
        onRotateSelected
      })
    );

    fireEvent.keyDown(window, { key: 'r' });

    expect(onRotateSelected).toHaveBeenCalledTimes(1);
  });

  it('invokes onUnplaceSelected on key U when in position mode', () => {
    const onUnplaceSelected = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.position,
        setMode: vi.fn(),
        onUnplaceSelected
      })
    );

    fireEvent.keyDown(window, { key: 'u' });

    expect(onUnplaceSelected).toHaveBeenCalledTimes(1);
  });

  it('does not invoke onRotateSelected or onUnplaceSelected when not in position mode', () => {
    const onRotateSelected = vi.fn();
    const onUnplaceSelected = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.read,
        setMode: vi.fn(),
        onRotateSelected,
        onUnplaceSelected
      })
    );

    fireEvent.keyDown(window, { key: 'r' });
    fireEvent.keyDown(window, { key: 'u' });

    expect(onRotateSelected).not.toHaveBeenCalled();
    expect(onUnplaceSelected).not.toHaveBeenCalled();
  });

  it('ignores shortcuts when event target is an input element', () => {
    const setMode = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.read,
        setMode
      })
    );

    const input = document.createElement('input');
    document.body.appendChild(input);

    fireEvent.keyDown(input, { key: '2' });

    expect(setMode).not.toHaveBeenCalled();

    document.body.removeChild(input);
  });

  it.each([
    ['Escape', {}],
    ['Delete', {}],
    ['d', { ctrlKey: true }]
  ])('ignores %s while a modal dialog is open', (key, modifiers) => {
    const onClearSelection = vi.fn();
    const onDeleteSelected = vi.fn();
    const onDuplicateSelected = vi.fn();
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'alertdialog');
    dialog.setAttribute('aria-modal', 'true');
    document.body.append(dialog);
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.plants,
        setMode: vi.fn(),
        onClearSelection,
        onDeleteSelected,
        onDuplicateSelected
      })
    );

    fireEvent.keyDown(window, { key, ...modifiers });
    dialog.remove();

    expect(onClearSelection).not.toHaveBeenCalled();
    expect(onDeleteSelected).not.toHaveBeenCalled();
    expect(onDuplicateSelected).not.toHaveBeenCalled();
  });

  it.each([
    ['Delete', {}],
    ['d', { ctrlKey: true }]
  ])(
    'ignores %s while the crop retirement dialog is open',
    (key, modifiers) => {
      const onDeleteSelected = vi.fn();
      const onDuplicateSelected = vi.fn();
      const crop = buildCropPlacementItem({ enteredAt: '2026-03-01' });
      const dialog = render(
        createElement(CropRetirementDialog, {
          isOpen: true,
          plan: planCropRetirement([crop], '2026-12-06'),
          onConfirm: vi.fn(),
          onCancel: vi.fn()
        })
      );
      renderHook(() =>
        useLayoutKeyboardShortcuts({
          mode: LAYOUT_MODES.plants,
          setMode: vi.fn(),
          onDeleteSelected,
          onDuplicateSelected
        })
      );

      fireEvent.keyDown(window, { key, ...modifiers });
      dialog.unmount();

      expect(onDeleteSelected).not.toHaveBeenCalled();
      expect(onDuplicateSelected).not.toHaveBeenCalled();
    }
  );
});

describe('useLayoutKeyboardShortcuts with a held key', () => {
  it('repeats the zoom but not a snap', () => {
    const zoomIn = vi.fn();
    const toggleGridSnap = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: LAYOUT_MODES.position,
        setMode: vi.fn(),
        scopes: [SHORTCUT_SCOPES.viewport, SHORTCUT_SCOPES.snaps],
        commands: {
          [LAYOUT_SHORTCUT_IDS.zoomIn]: { run: zoomIn, isBlocked: false },
          [LAYOUT_SHORTCUT_IDS.gridSnap]: {
            run: toggleGridSnap,
            isBlocked: false
          }
        }
      })
    );

    fireEvent.keyDown(window, { key: '+' });
    fireEvent.keyDown(window, { key: 'g' });
    expect(zoomIn).toHaveBeenCalledOnce();
    expect(toggleGridSnap).toHaveBeenCalledOnce();

    expect(fireEvent.keyDown(window, { key: '+', repeat: true })).toBe(false);
    expect(fireEvent.keyDown(window, { key: 'g', repeat: true })).toBe(false);
    expect(zoomIn).toHaveBeenCalledTimes(2);
    expect(toggleGridSnap).toHaveBeenCalledOnce();
  });
});

describe('useLocationLayoutShortcuts with a greenhouse selected', () => {
  function setup(selectedGreenhouseId: string | null) {
    const editor = {
      mode: LAYOUT_MODES.position,
      selectedGreenhouseId,
      greenhouse: { rotate: vi.fn(), unplace: vi.fn() },
      rotateBedBy: vi.fn(),
      unplaceSelected: vi.fn(),
      deselectBed: vi.fn(),
      save: vi.fn(),
      dirty: false
    };
    renderHook(() =>
      useLocationLayoutShortcuts({
        editor: editor as never,
        placement: {} as never,
        selectedBedId: null,
        onModeChange: vi.fn(),
        onRequestDeleteBed: vi.fn(),
        onFitToView: vi.fn()
      })
    );
    return editor;
  }

  it('rotates the greenhouse ninety degrees on R', () => {
    const editor = setup('gh-1');

    fireEvent.keyDown(window, { key: 'r' });

    expect(editor.greenhouse.rotate).toHaveBeenCalledExactlyOnceWith(90);
    expect(editor.rotateBedBy).not.toHaveBeenCalled();
  });

  it('takes the greenhouse out of the plan on U', () => {
    const editor = setup('gh-1');

    fireEvent.keyDown(window, { key: 'u' });

    expect(editor.greenhouse.unplace).toHaveBeenCalledTimes(1);
    expect(editor.unplaceSelected).not.toHaveBeenCalled();
  });

  it('clears the selection on Escape', () => {
    const editor = setup('gh-1');

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(editor.deselectBed).toHaveBeenCalledTimes(1);
  });

  it('does nothing on R with no selection', () => {
    const editor = setup(null);

    fireEvent.keyDown(window, { key: 'r' });

    expect(editor.greenhouse.rotate).not.toHaveBeenCalled();
    expect(editor.rotateBedBy).not.toHaveBeenCalled();
  });
});

describe('useLayoutKeyboardShortcuts while placing a transplant', () => {
  function renderPlacing(mode: LayoutMode = LAYOUT_MODES.plants) {
    const handlers = {
      setMode: vi.fn(),
      setTool: vi.fn(),
      onRotateSelected: vi.fn(),
      onUnplaceSelected: vi.fn(),
      onDeleteSelected: vi.fn(),
      onDuplicateSelected: vi.fn(),
      onClearSelection: vi.fn(),
      onFitToView: vi.fn(),
      onSave: vi.fn(),
      onTransplantEscape: vi.fn()
    };
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode,
        canSave: true,
        isTransplantPlacing: true,
        ...handlers
      })
    );
    return handlers;
  }

  it.each([
    [{ key: 'Delete' }, LAYOUT_MODES.plants],
    [{ key: 'd', ctrlKey: true }, LAYOUT_MODES.plants],
    [{ key: 's', ctrlKey: true }, LAYOUT_MODES.plants],
    [{ key: '1' }, LAYOUT_MODES.plants],
    [{ key: '2' }, LAYOUT_MODES.plants],
    [{ key: '3' }, LAYOUT_MODES.plants],
    [{ key: 'v' }, LAYOUT_MODES.plants],
    [{ key: 'p' }, LAYOUT_MODES.plants],
    [{ key: 'b' }, LAYOUT_MODES.plants],
    [{ key: 'r' }, LAYOUT_MODES.position],
    [{ key: 'u' }, LAYOUT_MODES.position]
  ] as const)('ignores %o', (event, mode) => {
    const handlers = renderPlacing(mode);

    fireEvent.keyDown(window, event);

    Object.values(handlers).forEach((handler) =>
      expect(handler).not.toHaveBeenCalled()
    );
  });

  it('sends Escape to the transplant and not to the selection', () => {
    const handlers = renderPlacing();

    fireEvent.keyDown(window, { key: 'Escape' });

    expect(handlers.onTransplantEscape).toHaveBeenCalledTimes(1);
    expect(handlers.onClearSelection).not.toHaveBeenCalled();
  });

  it.each(['f', '0'])('fits the view on %s', (key) => {
    const handlers = renderPlacing();

    fireEvent.keyDown(window, { key });

    expect(handlers.onFitToView).toHaveBeenCalledTimes(1);
  });
});
