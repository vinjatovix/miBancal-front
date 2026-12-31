import { describe, expect, it, vi } from 'vitest';

import { LAYOUT_MODES } from '../../../../../../src/components/beds/layout/utils/layoutTypes';
import {
  PLAN_ACTIONS,
  runPlanAction,
  type PlanAction,
  type PlanCommands
} from '../../../../../../src/pages/locations/LocationLayoutPage/hooks/cropDetails/planActions';
import {
  BRUSH_PATTERNS,
  PLANTING_TOOLS
} from '../../../../../../src/types/PlantInstance/brushSelectionTypes';
import { buildPlantListItem } from '../../../../../fixtures/plants/buildPlantListItem';

const ids = new Set(['a', 'b']);
const plant = buildPlantListItem();
const drop = vi.fn();

const ROWS: readonly (readonly [PlanAction, readonly unknown[]])[] = [
  [{ kind: PLAN_ACTIONS.save }, []],
  [{ kind: PLAN_ACTIONS.changeSelection, ids }, [ids]],
  [
    { kind: PLAN_ACTIONS.markUnplaced, bedId: 'bed', cropIds: ['a'] },
    ['bed', ['a']]
  ],
  [
    { kind: PLAN_ACTIONS.changeMode, mode: LAYOUT_MODES.read },
    [LAYOUT_MODES.read]
  ],
  [
    {
      kind: PLAN_ACTIONS.changeTool,
      tool: PLANTING_TOOLS.brush,
      pattern: BRUSH_PATTERNS.individual
    },
    [PLANTING_TOOLS.brush, BRUSH_PATTERNS.individual]
  ],
  [{ kind: PLAN_ACTIONS.choosePlant, plant }, [plant]],
  [{ kind: PLAN_ACTIONS.transplant }, []],
  [{ kind: PLAN_ACTIONS.retire }, []],
  [
    { kind: PLAN_ACTIONS.thinHole, seedId: 'seed', keepIds: ids },
    ['seed', ids]
  ],
  [{ kind: PLAN_ACTIONS.duplicate }, []],
  [{ kind: PLAN_ACTIONS.delete, seedId: 'seed', keepIds: ids }, ['seed', ids]],
  [{ kind: PLAN_ACTIONS.closeSheet }, []],
  [{ kind: PLAN_ACTIONS.dropPlant, drop }, [drop]],
  [{ kind: PLAN_ACTIONS.changeStatus, status: 'growing' }, ['growing']],
  [{ kind: PLAN_ACTIONS.undo }, []]
];

describe('runPlanAction', () => {
  it('covers every action', () => {
    expect([...ROWS.map(([{ kind }]) => kind), PLAN_ACTIONS.moveCrops]).toEqual(
      expect.arrayContaining(Object.values(PLAN_ACTIONS))
    );
  });

  it('runs the move that was waiting', () => {
    const move = vi.fn();

    runPlanAction(
      { kind: PLAN_ACTIONS.moveCrops, move },
      {} as unknown as PlanCommands
    );

    expect(move).toHaveBeenCalledOnce();
  });

  it.each(ROWS)('runs only the command of %o', (action, args) => {
    const calls: unknown[] = [];
    const record =
      (kind: string) =>
      (...received: readonly unknown[]) => {
        calls.push([kind, received]);
      };
    const commands = Object.fromEntries(
      Object.values(PLAN_ACTIONS).map((kind) => [kind, vi.fn(record(kind))])
    ) as unknown as PlanCommands;

    runPlanAction(action, commands);

    expect(calls).toEqual([[action.kind, args]]);
  });
});
