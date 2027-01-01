import type { IconName } from '../../../shared/components/Icon/iconPaths';
import type { TaskType } from './taskTypes';

export const TASK_ICONS = {
  watering: 'water_drop',
  fertilization: 'eco',
  pruning: 'content_cut',
  harvest: 'sheaf_of_rice',
  treatment: 'local_pharmacy',
  transplant: 'sync_alt',
  rotation: 'recycling',
  recovery: 'check_circle',
  handover: 'potted_plant',
  weeding: 'clover',
  mulching: 'fallen_leaf',
  staking: 'knot',
  soilPreparation: 'pickaxe',
  thinning: 'pinching_hand',
  prickingOut: 'spoon',
  sowing: 'psychiatry',
  seedlingPlanting: 'local_florist',
  unknown: 'info'
} as const satisfies Record<TaskType | 'unknown', IconName>;
