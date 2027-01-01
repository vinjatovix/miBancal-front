import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import LayoutPlanNotice from '../../src/components/beds/layout/LayoutPlanNotice';
import LocationLayoutCanvas from '../../src/components/beds/layout/LocationLayoutCanvas';
import { touchSurfacesFor } from '../../src/pages/locations/LocationLayoutPage/hooks/touch/touchSurfaces';
import { LAYOUT_MODES } from '../../src/components/beds/layout/utils/layoutTypes';
import type { ResolvedBed } from '../../src/components/beds/layout/utils/layoutTypes';
import type { BedViewportState } from '../../src/components/beds/visualizer/hooks/useBedViewport';
import { t } from '../../src/i18n/core/t';
import TouchBottomBar from '../../src/pages/locations/LocationLayoutPage/components/TouchBottomBar';
import SavingLeavePrompt from '../../src/pages/locations/LocationLayoutPage/components/SavingLeavePrompt';
import { ControlLockContext } from '../../src/shared/hooks/controlLock';
import { expectNoAxeViolations } from '../test-utils/axe';
import '../../src/i18n/messages/beds';
import '../../src/i18n/messages/layoutSaving';

const NOTICES = [
  { text: t('layoutSaving.in_progress') },
  { text: t('layoutSaving.slow') },
  { text: t('layoutSaving.saved_outdated'), onRetry: vi.fn() },
  { text: t('layoutSaving.pending_outdated'), onRetry: vi.fn() }
];

const BEDS: readonly ResolvedBed[] = [
  {
    id: 'bed-1',
    name: 'Tomates',
    width: 100,
    height: 50,
    shape: { kind: 'rectangle' },
    position: { x: 0, y: 0 },
    rotation: 0
  },
  {
    id: 'bed-2',
    name: 'Lechugas',
    width: 80,
    height: 80,
    shape: { kind: 'rectangle' },
    position: { x: 200, y: 200 },
    rotation: 0
  }
];

function buildViewport(): BedViewportState {
  return {
    zoom: 1,
    panX: 0,
    panY: 0,
    isDragging: false,
    zoomPercent: 100,
    zoomIn: vi.fn(),
    zoomOut: vi.fn(),
    resetZoom: vi.fn(),
    fitToBounds: vi.fn(),
    panBy: vi.fn(),
    animateTo: vi.fn(),
    onPointerDown: vi.fn(),
    onPointerMove: vi.fn(),
    onPointerUp: vi.fn(),
    panByPixels: vi.fn(),
    zoomAtPoint: vi.fn(),
    setMaxZoom: vi.fn()
  };
}

describe('LocationLayoutCanvas a11y', () => {
  it.each(['read', 'position'] as const)(
    'has no axe violations with interactive beds in %s mode',
    async (mode) => {
      const { container } = render(
        <LocationLayoutCanvas
          beds={BEDS}
          viewBox="0 0 400 400"
          label="Plano de Huerto"
          mode={mode}
          selectedId="bed-1"
          viewport={buildViewport()}
        />
      );

      await expectNoAxeViolations(container);
    }
  );

  it('has no axe violations with a selected round bed', async () => {
    const round: ResolvedBed = {
      id: 'bed-round',
      name: 'Aromáticas',
      width: 60,
      height: 60,
      shape: { kind: 'circle' },
      position: { x: 100, y: 100 },
      rotation: 0
    };
    const { container } = render(
      <LocationLayoutCanvas
        beds={[...BEDS, round]}
        viewBox="0 0 400 400"
        label="Plano de Huerto"
        mode="position"
        selectedId="bed-round"
        viewport={buildViewport()}
      />
    );

    expect(container.querySelector('circle')).not.toBeNull();
    await expectNoAxeViolations(container);
  });

  describe.each(['light', 'dark'] as const)(
    'while the plan is saved in the %s theme',
    (theme) => {
      it('has no axe violations in a plan that can only be looked at', async () => {
        const { container } = render(
          <ControlLockContext value>
            <TouchBottomBar
              touch={{
                surfaces: touchSurfacesFor({
                  mode: LAYOUT_MODES.plants,
                  isPlacing: false,
                  isTransplantPlacing: false,
                  hasSelection: false,
                  unplacedCropCount: 2,
                  unplacedItemCount: 0,
                  isDirty: true
                }),
                openerOf: () => () => undefined,
                openSheet: vi.fn()
              }}
              actions={{
                dirty: true,
                saving: true,
                isSaveBlocked: false,
                canUndo: true,
                canRedo: false,
                onUndo: vi.fn(),
                onRedo: vi.fn(),
                onSave: vi.fn(),
                onDiscard: vi.fn()
              }}
              pendingCount={2}
              activePlant={null}
              barRef={null}
            />
            <LocationLayoutCanvas
              beds={BEDS}
              viewBox="0 0 400 400"
              label="Plano de Huerto"
              mode="position"
              selectedId="bed-1"
              viewport={buildViewport()}
              isViewOnly
            />
          </ControlLockContext>
        );

        expect(
          screen.getByRole('button', { name: 'Guardando...' })
        ).toHaveAttribute('aria-disabled', 'true');
        await expectNoAxeViolations(container, { theme });
      });

      it.each(NOTICES)(
        'has no axe violations with the notice «$text»',
        async (content) => {
          const { container } = render(<LayoutPlanNotice content={content} />);

          await expectNoAxeViolations(container, { theme });
        }
      );

      it('has no axe violations in the question before leaving', async () => {
        const { container } = render(
          <SavingLeavePrompt isSaving proceed={vi.fn()} reset={vi.fn()} />
        );

        expect(screen.getByRole('alertdialog')).toBeInTheDocument();
        await expectNoAxeViolations(container, { theme });
      });
    }
  );
});
