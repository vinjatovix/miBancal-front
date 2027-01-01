import type { LayoutGlyphName } from '../../../../components/beds/layout/LayoutGlyph';
import {
  LAYOUT_MODES,
  type LayoutMode
} from '../../../../components/beds/layout/utils/layoutTypes';
import type { I18nKey } from '../../../../i18n/core/types';

export const HELP_SYMBOLS = {
  add: 'add',
  more: 'more'
} as const;

export type HelpSymbol = (typeof HELP_SYMBOLS)[keyof typeof HELP_SYMBOLS];

export interface HelpTopic {
  readonly icon: LayoutGlyphName | HelpSymbol;
  readonly nameKey: I18nKey;
  readonly textKey: I18nKey;
}

export interface HelpGroup {
  readonly titleKey: I18nKey;
  readonly topics: readonly HelpTopic[];
}

const MODES: HelpGroup = {
  titleKey: 'touchPlan.help.modes',
  topics: [
    {
      icon: 'eye',
      nameKey: 'bed.layout.mode_view',
      textKey: 'touchPlan.help.view'
    },
    {
      icon: 'move',
      nameKey: 'bed.layout.mode_position_short',
      textKey: 'touchPlan.help.position'
    },
    {
      icon: 'seed',
      nameKey: 'bed.layout.mode_plants',
      textKey: 'touchPlan.help.plants'
    }
  ]
};

const PATTERNS: HelpGroup = {
  titleKey: 'touchPlan.help.patterns',
  topics: [
    {
      icon: 'seed',
      nameKey: 'bed.placement.tool_single_plant_short',
      textKey: 'touchPlan.help.individual'
    },
    {
      icon: 'row-single',
      nameKey: 'bed.placement.brush_single_row',
      textKey: 'touchPlan.help.single_row'
    },
    {
      icon: 'row-double',
      nameKey: 'bed.placement.brush_double_row',
      textKey: 'touchPlan.help.double_row'
    },
    {
      icon: 'row-staggered',
      nameKey: 'bed.placement.brush_staggered_triangle',
      textKey: 'touchPlan.help.staggered'
    }
  ]
};

const ADD: HelpTopic = {
  icon: HELP_SYMBOLS.add,
  nameKey: 'bed.layout.add_menu.trigger',
  textKey: 'touchPlan.help.add'
};

const UNDO: HelpTopic = {
  icon: 'undo',
  nameKey: 'location.layout.touch.undo',
  textKey: 'touchPlan.help.undo'
};

const MORE: HelpTopic = {
  icon: HELP_SYMBOLS.more,
  nameKey: 'touchPlan.more.label',
  textKey: 'touchPlan.help.more'
};

const FULLSCREEN: HelpTopic = {
  icon: 'fullscreen',
  nameKey: 'bed.visualizer.fullscreen_enter',
  textKey: 'touchPlan.help.fullscreen'
};

export interface TouchHelpContext {
  readonly mode: LayoutMode;
  readonly isPlacing: boolean;
  readonly hasPatterns: boolean;
  readonly hasUndo: boolean;
}

function othersOf(topics: readonly HelpTopic[]): HelpGroup {
  return { titleKey: 'touchPlan.help.others', topics };
}

export function touchHelpFor({
  mode,
  isPlacing,
  hasPatterns,
  hasUndo
}: TouchHelpContext): readonly HelpGroup[] {
  const undo = hasUndo ? [UNDO] : [];
  if (isPlacing) {
    const others = othersOf([...undo, FULLSCREEN]);
    return hasPatterns ? [PATTERNS, others] : [others];
  }
  const add = mode === LAYOUT_MODES.plants ? [] : [ADD];
  return [MODES, othersOf([...add, ...undo, MORE])];
}
