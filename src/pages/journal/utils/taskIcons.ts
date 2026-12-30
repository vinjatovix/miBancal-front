import type { IconName } from '../../../shared/components/Icon/iconPaths';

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
  unknown: 'info'
} as const satisfies Record<string, IconName>;
