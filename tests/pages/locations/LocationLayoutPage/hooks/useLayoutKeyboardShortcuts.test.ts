import { fireEvent, render, renderHook } from '@testing-library/react';
import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';

import CropRetirementDialog from '../../../../../src/components/beds/layout/CropRetirementDialog';
import { planCropRetirement } from '../../../../../src/components/beds/layout/cropRetirementPlan';
import { buildCropPlacementItem } from '../../../../fixtures/plantInstances/buildPlantInstance';

import { useLocationLayoutShortcuts } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLocationLayoutShortcuts';
import { useLayoutKeyboardShortcuts } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useLayoutKeyboardShortcuts';

describe('useLayoutKeyboardShortcuts', () => {
  it.each([
    ['1', 'read', 'position'],
    ['2', 'position', 'read'],
    ['3', 'plants', 'read']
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
    ['v', 'select'],
    ['p', 'plant-single'],
    ['b', 'brush']
  ] as const)(
    'switches tool to %s on key %s when in plants mode',
    (key, expectedTool) => {
      const setTool = vi.fn();
      renderHook(() =>
        useLayoutKeyboardShortcuts({
          mode: 'plants',
          setMode: vi.fn(),
          setTool
        })
      );

      fireEvent.keyDown(window, { key });

      expect(setTool).toHaveBeenCalledWith(expectedTool);
    }
  );

  it('invokes onDeleteSelected on Delete key', () => {
    const onDeleteSelected = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: 'plants',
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
        mode: 'plants',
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
        mode: 'plants',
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
        mode: 'read',
        setMode: vi.fn(),
        onFitToView
      })
    );

    fireEvent.keyDown(window, { key: 'f' });

    expect(onFitToView).toHaveBeenCalledTimes(1);
  });

  it('invokes onSave on Ctrl+S when canSave is true', () => {
    const onSave = vi.fn();
    renderHook(() =>
      useLayoutKeyboardShortcuts({
        mode: 'position',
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
        mode: 'position',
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
        mode: 'position',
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
        mode: 'read',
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
        mode: 'read',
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
        mode: 'plants',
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
          mode: 'plants',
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

describe('useLocationLayoutShortcuts with a greenhouse selected', () => {
  function setup(selectedGreenhouseId: string | null) {
    const editor = {
      mode: 'position',
      selectedGreenhouseId,
      greenhouse: { rotate: vi.fn(), unplace: vi.fn() },
      rotateBedBy: vi.fn(),
      unplaceSelected: vi.fn(),
      deselectBed: vi.fn(),
      save: vi.fn(),
      dirty: false,
      saving: false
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
  function renderPlacing(mode: 'position' | 'plants' = 'plants') {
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
    [{ key: 'Delete' }, 'plants'],
    [{ key: 'd', ctrlKey: true }, 'plants'],
    [{ key: 's', ctrlKey: true }, 'plants'],
    [{ key: '1' }, 'plants'],
    [{ key: '2' }, 'plants'],
    [{ key: '3' }, 'plants'],
    [{ key: 'v' }, 'plants'],
    [{ key: 'p' }, 'plants'],
    [{ key: 'b' }, 'plants'],
    [{ key: 'r' }, 'position'],
    [{ key: 'u' }, 'position']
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
