import type { I18nKey } from '../../../i18n/core/types';
import type { BedType } from '../../../types/Bed/Bed';
import type { KnownBedShapeKind } from '../../../types/Bed/BedShape';

export type GrowingSpaceKind = 'bed' | 'container' | 'seedbed';
export type BedShapeField = 'width' | 'height' | 'diameter' | 'depth';

export interface DimensionText {
  readonly labelKey: I18nKey;
  readonly placeholderKey: I18nKey;
}

export interface GrowingSpaceProfile {
  readonly kind: GrowingSpaceKind;
  readonly createTitleKey: I18nKey;
  readonly helpKey: I18nKey;
  readonly nameLabelKey: I18nKey;
  readonly namePlaceholderKey: I18nKey;
  readonly initialShape: KnownBedShapeKind;
  readonly shapeOrder: readonly KnownBedShapeKind[];
  readonly shapeLabelKeys: Readonly<Record<KnownBedShapeKind, I18nKey>>;
  readonly dimensions: Readonly<
    Record<
      KnownBedShapeKind,
      Readonly<Partial<Record<BedShapeField, DimensionText>>>
    >
  >;
  readonly fixedBedType: BedType | null;
}

export const GROWING_SPACE_KINDS: readonly GrowingSpaceKind[] = [
  'bed',
  'container',
  'seedbed'
] as const;

export const GROWING_SPACE_PROFILES: Readonly<
  Record<GrowingSpaceKind, GrowingSpaceProfile>
> = {
  bed: {
    kind: 'bed',
    createTitleKey: 'bed.form.profiles.bed.create_title',
    helpKey: 'bed.form.profiles.bed.help',
    nameLabelKey: 'bed.form.profiles.bed.name_label',
    namePlaceholderKey: 'bed.form.profiles.bed.name_placeholder',
    initialShape: 'rectangle',
    shapeOrder: ['rectangle', 'circle'],
    shapeLabelKeys: {
      rectangle: 'bed.form.shape.rectangle',
      circle: 'bed.form.shape.circle'
    },
    dimensions: {
      rectangle: {
        width: {
          labelKey: 'bed.form.width_label',
          placeholderKey: 'bed.form.profiles.bed.rectangle.width_placeholder'
        },
        height: {
          labelKey: 'bed.form.height_label',
          placeholderKey: 'bed.form.profiles.bed.rectangle.height_placeholder'
        },
        depth: {
          labelKey: 'bed.form.depth_plain_label',
          placeholderKey: 'bed.form.profiles.bed.rectangle.depth_placeholder'
        }
      },
      circle: {
        diameter: {
          labelKey: 'bed.form.diameter_label',
          placeholderKey: 'bed.form.profiles.bed.circle.diameter_placeholder'
        },
        depth: {
          labelKey: 'bed.form.depth_plain_label',
          placeholderKey: 'bed.form.profiles.bed.circle.depth_placeholder'
        }
      }
    },
    fixedBedType: null
  },
  container: {
    kind: 'container',
    createTitleKey: 'bed.form.profiles.container.create_title',
    helpKey: 'bed.form.profiles.container.help',
    nameLabelKey: 'bed.form.profiles.container.name_label',
    namePlaceholderKey: 'bed.form.profiles.container.name_placeholder',
    initialShape: 'circle',
    shapeOrder: ['circle', 'rectangle'],
    shapeLabelKeys: {
      rectangle: 'bed.form.shape.rectangle_planter',
      circle: 'bed.form.shape.circle'
    },
    dimensions: {
      circle: {
        diameter: {
          labelKey: 'bed.form.diameter_label',
          placeholderKey:
            'bed.form.profiles.container.circle.diameter_placeholder'
        },
        depth: {
          labelKey: 'bed.form.depth_label',
          placeholderKey: 'bed.form.profiles.container.circle.depth_placeholder'
        }
      },
      rectangle: {
        width: {
          labelKey: 'bed.form.width_label',
          placeholderKey:
            'bed.form.profiles.container.rectangle.width_placeholder'
        },
        height: {
          labelKey: 'bed.form.height_label',
          placeholderKey:
            'bed.form.profiles.container.rectangle.height_placeholder'
        },
        depth: {
          labelKey: 'bed.form.depth_label',
          placeholderKey:
            'bed.form.profiles.container.rectangle.depth_placeholder'
        }
      }
    },
    fixedBedType: 'container'
  },
  seedbed: {
    kind: 'seedbed',
    createTitleKey: 'bed.form.profiles.seedbed.create_title',
    helpKey: 'bed.form.profiles.seedbed.help',
    nameLabelKey: 'bed.form.profiles.seedbed.name_label',
    namePlaceholderKey: 'bed.form.profiles.seedbed.name_placeholder',
    initialShape: 'rectangle',
    shapeOrder: ['rectangle', 'circle'],
    shapeLabelKeys: {
      rectangle: 'bed.form.shape.rectangle',
      circle: 'bed.form.shape.circle'
    },
    dimensions: {
      rectangle: {
        width: {
          labelKey: 'bed.form.width_label',
          placeholderKey:
            'bed.form.profiles.seedbed.rectangle.width_placeholder'
        },
        height: {
          labelKey: 'bed.form.height_label',
          placeholderKey:
            'bed.form.profiles.seedbed.rectangle.height_placeholder'
        },
        depth: {
          labelKey: 'bed.form.depth_plain_label',
          placeholderKey:
            'bed.form.profiles.seedbed.rectangle.depth_placeholder'
        }
      },
      circle: {
        diameter: {
          labelKey: 'bed.form.diameter_label',
          placeholderKey:
            'bed.form.profiles.seedbed.circle.diameter_placeholder'
        },
        depth: {
          labelKey: 'bed.form.depth_plain_label',
          placeholderKey: 'bed.form.profiles.seedbed.circle.depth_placeholder'
        }
      }
    },
    fixedBedType: 'seedbed'
  }
};

const BED_TYPE_TO_PROFILE_KIND: Readonly<
  Record<BedType | '', GrowingSpaceKind>
> = {
  '': 'bed',
  raised_bed: 'bed',
  in_ground: 'bed',
  container: 'container',
  seedbed: 'seedbed'
};

export function profileForBedType(bedType: BedType | ''): GrowingSpaceProfile {
  const kind = BED_TYPE_TO_PROFILE_KIND[bedType] ?? 'bed';
  return GROWING_SPACE_PROFILES[kind];
}
