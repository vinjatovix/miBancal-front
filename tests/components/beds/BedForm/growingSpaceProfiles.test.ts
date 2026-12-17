import { describe, expect, it } from 'vitest';

import {
  GROWING_SPACE_KINDS,
  GROWING_SPACE_PROFILES,
  profileForBedType
} from '../../../../src/components/beds/BedForm/growingSpaceProfiles';
import { t } from '../../../../src/i18n/core/t';
import type { BedType } from '../../../../src/types/Bed/Bed';

describe('growingSpaceProfiles', () => {
  it('defines the expected growing space kinds in order', () => {
    const expectedKinds = ['bed', 'container', 'seedbed'] as const;

    expect(GROWING_SPACE_KINDS).toEqual(expectedKinds);
  });

  describe.each([
    [
      'bed',
      'Nuevo bancal',
      'Un bancal elevado o en el suelo para cultivar directamente. Las medidas van en centímetros.',
      'Nombre del bancal',
      'Bancal de aromáticas',
      'rectangle',
      ['rectangle', 'circle'],
      null
    ],
    [
      'container',
      'Nueva maceta o contenedor',
      'Una maceta, jardinera o saco con sustrato. Indica la profundidad del sustrato, no la altura de la maceta.',
      'Nombre de la maceta o contenedor',
      'Maceta de albahaca',
      'circle',
      ['circle', 'rectangle'],
      'container'
    ],
    [
      'seedbed',
      'Nuevo semillero',
      'Una bandeja de alveolos para germinar antes de trasplantar. Una bandeja estándar mide 40 × 30 × 8 cm.',
      'Nombre del semillero',
      'Bandeja de tomates',
      'rectangle',
      ['rectangle', 'circle'],
      'seedbed'
    ]
  ] as const)(
    'profile %s',
    (
      kind,
      expectedTitle,
      expectedHelp,
      expectedNameLabel,
      expectedNamePlaceholder,
      expectedInitialShape,
      expectedShapeOrder,
      expectedFixedType
    ) => {
      it(`configures creation title for ${kind}`, () => {
        const profile = GROWING_SPACE_PROFILES[kind];

        expect(t(profile.createTitleKey)).toBe(expectedTitle);
      });

      it(`configures help text for ${kind}`, () => {
        const profile = GROWING_SPACE_PROFILES[kind];

        expect(t(profile.helpKey)).toBe(expectedHelp);
      });

      it(`configures name label for ${kind}`, () => {
        const profile = GROWING_SPACE_PROFILES[kind];

        expect(t(profile.nameLabelKey)).toBe(expectedNameLabel);
      });

      it(`configures name placeholder for ${kind}`, () => {
        const profile = GROWING_SPACE_PROFILES[kind];

        expect(t(profile.namePlaceholderKey)).toBe(expectedNamePlaceholder);
      });

      it(`configures initial shape for ${kind}`, () => {
        const profile = GROWING_SPACE_PROFILES[kind];

        expect(profile.initialShape).toBe(expectedInitialShape);
      });

      it(`configures shape order for ${kind}`, () => {
        const profile = GROWING_SPACE_PROFILES[kind];

        expect(profile.shapeOrder).toEqual(expectedShapeOrder);
      });

      it(`configures fixed bed type for ${kind}`, () => {
        const profile = GROWING_SPACE_PROFILES[kind];

        expect(profile.fixedBedType).toBe(expectedFixedType);
      });
    }
  );

  describe('shape names and dimensions', () => {
    it('provides shape names for bed profile', () => {
      const profile = GROWING_SPACE_PROFILES.bed;

      expect(t(profile.shapeLabelKeys.rectangle)).toBe('Rectangular');
      expect(t(profile.shapeLabelKeys.circle)).toBe('Redonda');
    });

    it('provides planter rectangle shape name for container profile', () => {
      const profile = GROWING_SPACE_PROFILES.container;

      expect(t(profile.shapeLabelKeys.rectangle)).toBe(
        'Rectangular (jardinera)'
      );
      expect(t(profile.shapeLabelKeys.circle)).toBe('Redonda');
    });

    it('provides shape names for seedbed profile', () => {
      const profile = GROWING_SPACE_PROFILES.seedbed;

      expect(t(profile.shapeLabelKeys.rectangle)).toBe('Rectangular');
      expect(t(profile.shapeLabelKeys.circle)).toBe('Redonda');
    });

    it('configures dimensions for bed rectangle', () => {
      const dimensions = GROWING_SPACE_PROFILES.bed.dimensions.rectangle;

      expect(t(dimensions.width!.labelKey)).toBe('Ancho (cm)');
      expect(t(dimensions.width!.placeholderKey)).toBe('120');
      expect(t(dimensions.height!.labelKey)).toBe('Largo (cm)');
      expect(t(dimensions.height!.placeholderKey)).toBe('300');
      expect(t(dimensions.depth!.labelKey)).toBe('Profundidad (cm)');
      expect(t(dimensions.depth!.placeholderKey)).toBe('30');
      expect(dimensions.diameter).toBeUndefined();
    });

    it('configures dimensions for bed circle', () => {
      const dimensions = GROWING_SPACE_PROFILES.bed.dimensions.circle;

      expect(t(dimensions.diameter!.labelKey)).toBe('Diámetro (cm)');
      expect(t(dimensions.diameter!.placeholderKey)).toBe('120');
      expect(t(dimensions.depth!.labelKey)).toBe('Profundidad (cm)');
      expect(t(dimensions.depth!.placeholderKey)).toBe('30');
      expect(dimensions.width).toBeUndefined();
      expect(dimensions.height).toBeUndefined();
    });

    it('configures dimensions for container circle', () => {
      const dimensions = GROWING_SPACE_PROFILES.container.dimensions.circle;

      expect(t(dimensions.diameter!.labelKey)).toBe('Diámetro (cm)');
      expect(t(dimensions.diameter!.placeholderKey)).toBe('40');
      expect(t(dimensions.depth!.labelKey)).toBe(
        'Profundidad de sustrato (cm)'
      );
      expect(t(dimensions.depth!.placeholderKey)).toBe('35');
      expect(dimensions.width).toBeUndefined();
      expect(dimensions.height).toBeUndefined();
    });

    it('configures dimensions for container rectangle', () => {
      const dimensions = GROWING_SPACE_PROFILES.container.dimensions.rectangle;

      expect(t(dimensions.width!.labelKey)).toBe('Ancho (cm)');
      expect(t(dimensions.width!.placeholderKey)).toBe('80');
      expect(t(dimensions.height!.labelKey)).toBe('Largo (cm)');
      expect(t(dimensions.height!.placeholderKey)).toBe('20');
      expect(t(dimensions.depth!.labelKey)).toBe(
        'Profundidad de sustrato (cm)'
      );
      expect(t(dimensions.depth!.placeholderKey)).toBe('20');
      expect(dimensions.diameter).toBeUndefined();
    });

    it('configures dimensions for seedbed rectangle', () => {
      const dimensions = GROWING_SPACE_PROFILES.seedbed.dimensions.rectangle;

      expect(t(dimensions.width!.labelKey)).toBe('Ancho (cm)');
      expect(t(dimensions.width!.placeholderKey)).toBe('40');
      expect(t(dimensions.height!.labelKey)).toBe('Largo (cm)');
      expect(t(dimensions.height!.placeholderKey)).toBe('30');
      expect(t(dimensions.depth!.labelKey)).toBe('Profundidad (cm)');
      expect(t(dimensions.depth!.placeholderKey)).toBe('8');
      expect(dimensions.diameter).toBeUndefined();
    });

    it('configures dimensions for seedbed circle', () => {
      const dimensions = GROWING_SPACE_PROFILES.seedbed.dimensions.circle;

      expect(t(dimensions.diameter!.labelKey)).toBe('Diámetro (cm)');
      expect(t(dimensions.diameter!.placeholderKey)).toBe('30');
      expect(t(dimensions.depth!.labelKey)).toBe('Profundidad (cm)');
      expect(t(dimensions.depth!.placeholderKey)).toBe('8');
      expect(dimensions.width).toBeUndefined();
      expect(dimensions.height).toBeUndefined();
    });
  });

  describe('profileForBedType', () => {
    it.each([
      ['', 'bed'],
      ['raised_bed', 'bed'],
      ['in_ground', 'bed'],
      ['container', 'container'],
      ['seedbed', 'seedbed']
    ] as const)(
      'maps bedType "%s" to profile "%s"',
      (bedType: BedType | '', expectedKind) => {
        const profile = profileForBedType(bedType);

        expect(profile.kind).toBe(expectedKind);
      }
    );
  });
});
