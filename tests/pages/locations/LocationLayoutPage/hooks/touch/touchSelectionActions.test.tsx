import { describe, expect, it, vi } from 'vitest';

import { bedActions } from '../../../../../../src/components/beds/layout/bedActionItems';
import { greenhouseActions } from '../../../../../../src/components/beds/layout/greenhouseActionItems';
import {
  splitTouchActions,
  touchItemActions,
  type TouchAction
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/touch/touchSelectionActions';

const REASON = 'Guarda o descarta los cambios.';

function keysOf(actions: readonly TouchAction[], hasExtraContent = false) {
  const { main, more } = splitTouchActions(actions, hasExtraContent);
  return {
    main: main.map(({ key }) => key),
    more: more.map(({ key }) => key)
  };
}

function actionsOfGreenhouse(writeDisabledReason?: string) {
  return touchItemActions(
    greenhouseActions({
      placed: true,
      writeDisabledReason,
      onEdit: vi.fn(),
      onRotate: vi.fn(),
      onUnplace: vi.fn(),
      onDelete: vi.fn()
    })
  );
}

describe('splitTouchActions', () => {
  it('leaves the most used actions of a bed in the bar', () => {
    const actions = touchItemActions(
      bedActions({
        onRotate: vi.fn(),
        onUnplace: vi.fn(),
        onEdit: vi.fn(),
        onDuplicateBed: vi.fn(),
        onViewAnomalies: vi.fn(),
        onDelete: vi.fn()
      })
    );

    expect(keysOf(actions)).toEqual({
      main: ['rotate', 'edit'],
      more: ['unplace', 'duplicate', 'anomalies', 'delete']
    });
  });

  it('shows every action in the bar when there are few', () => {
    const actions = touchItemActions(bedActions({ onViewAnomalies: vi.fn() }));

    expect(keysOf(actions)).toEqual({ main: ['anomalies'], more: [] });
  });

  it('moves a few actions out of the bar when more has to be shown', () => {
    const actions = touchItemActions(
      bedActions({ onEdit: vi.fn(), onDelete: vi.fn() })
    );

    expect(keysOf(actions, true)).toEqual({
      main: ['edit'],
      more: ['delete']
    });
  });

  it('moves the blocked actions to where their reason is shown', () => {
    expect(keysOf(actionsOfGreenhouse())).toEqual({
      main: ['edit', 'rotate'],
      more: ['unplace', 'delete']
    });
    expect(keysOf(actionsOfGreenhouse(REASON))).toEqual({
      main: ['rotate'],
      more: ['edit', 'unplace', 'delete']
    });
  });
});
