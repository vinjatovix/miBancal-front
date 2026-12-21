import { describe, expect, it } from 'vitest';

import { NAVIGATION_ITEMS } from '../../../src/components/layout/navigationItems';

describe('navigationItems', () => {
  it('contains plants, families, anomalies, gardenInputs, plantRelations, locations, reminders, cultivationLog and seeds in order', () => {
    const ids = NAVIGATION_ITEMS.map((item) => item.id);

    expect(ids).toEqual([
      'plants',
      'families',
      'anomalies',
      'gardenInputs',
      'plantRelations',
      'locations',
      'reminders',
      'cultivationLog',
      'seeds'
    ]);
  });

  it.each(['locations', 'reminders', 'cultivationLog', 'seeds'])(
    'requires a session for the %s entry',
    (id) => {
      const item = NAVIGATION_ITEMS.find((entry) => entry.id === id);

      expect(item?.requiresAuth).toBe(true);
    }
  );

  it.each([
    ['plants', 'app.nav.plants', '/plants', 'eco'],
    ['families', 'app.nav.families', '/families', 'biotech'],
    ['anomalies', 'app.nav.anomalies', '/anomalies', 'crisis_alert'],
    [
      'gardenInputs',
      'app.nav.gardenInputs',
      '/garden-inputs',
      'local_pharmacy'
    ],
    [
      'plantRelations',
      'app.nav.plantRelations',
      '/plant-relations',
      'plant_relations'
    ],
    ['locations', 'app.nav.locations', '/locations', 'yard'],
    ['reminders', 'app.nav.reminders', '/reminders', 'calendar_today'],
    [
      'cultivationLog',
      'app.nav.cultivationLog',
      '/cultivation-log',
      'menu_book'
    ],
    ['seeds', 'app.nav.seeds', '/seeds', 'grain']
  ] as const)(
    'configures %s with correct labelKey, path, and icon',
    (id, expectedLabelKey, expectedPath, expectedIcon) => {
      const item = NAVIGATION_ITEMS.find((entry) => entry.id === id);

      expect(item).toBeDefined();
      expect(item?.labelKey).toBe(expectedLabelKey);
      expect(item?.path).toBe(expectedPath);
      expect(item?.icon).toBe(expectedIcon);
    }
  );

  describe('isMatch matching rules', () => {
    it.each([
      ['/plants', true],
      ['/plants/', true],
      ['/plants/123', true],
      ['/plants/crear', true],
      ['/', false],
      ['/families', false],
      ['/settings', false],
      ['/login', false],
      ['/register', false],
      ['/admin', false],
      ['/admin/plants', false],
      ['/plants-other', false]
    ] as const)(
      'evaluates plants.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const plantsItem = NAVIGATION_ITEMS.find(
          (item) => item.id === 'plants'
        );

        const result = plantsItem?.isMatch(pathname);

        expect(result).toBe(expectedResult);
      }
    );

    it.each([
      ['/families', true],
      ['/families/', true],
      ['/families/456', true],
      ['/families/crear', true],
      ['/', false],
      ['/plants', false],
      ['/settings', false],
      ['/login', false],
      ['/register', false],
      ['/admin', false],
      ['/admin/families', false],
      ['/families-other', false]
    ] as const)(
      'evaluates families.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const familiesItem = NAVIGATION_ITEMS.find(
          (item) => item.id === 'families'
        );

        const result = familiesItem?.isMatch(pathname);

        expect(result).toBe(expectedResult);
      }
    );

    it.each([
      ['/anomalies', true],
      ['/anomalies/', true],
      ['/anomalies/pulgon-verde', true],
      ['/anomalies/new', true],
      ['/', false],
      ['/plants', false],
      ['/families', false],
      ['/anomalies-other', false]
    ] as const)(
      'evaluates anomalies.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const anomaliesItem = NAVIGATION_ITEMS.find(
          (item) => item.id === 'anomalies'
        );

        expect(anomaliesItem?.isMatch(pathname)).toBe(expectedResult);
      }
    );

    it.each([
      ['/garden-inputs', true],
      ['/garden-inputs/', true],
      ['/garden-inputs/purin-ortiga', true],
      ['/garden-inputs/new', true],
      ['/', false],
      ['/plants', false],
      ['/families', false],
      ['/anomalies', false],
      ['/garden-inputs-other', false]
    ] as const)(
      'evaluates gardenInputs.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const gardenInputsItem = NAVIGATION_ITEMS.find(
          (item) => item.id === 'gardenInputs'
        );

        const result = gardenInputsItem?.isMatch(pathname);

        expect(result).toBe(expectedResult);
      }
    );

    it.each([
      ['/plant-relations', true],
      ['/plant-relations/', true],
      ['/plant-relations/explorer', true],
      ['/', false],
      ['/plants', false],
      ['/families', false],
      ['/anomalies', false],
      ['/garden-inputs', false],
      ['/plant-relations-other', false]
    ] as const)(
      'evaluates plantRelations.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const plantRelationsItem = NAVIGATION_ITEMS.find(
          (item) => item.id === 'plantRelations'
        );

        const result = plantRelationsItem?.isMatch(pathname);

        expect(result).toBe(expectedResult);
      }
    );

    it.each([
      ['/locations', true],
      ['/locations/', true],
      ['/locations/123-abc', true],
      ['/locations/123-abc/layout', true],
      ['/', false],
      ['/plants', false],
      ['/families', false],
      ['/anomalies', false],
      ['/garden-inputs', false],
      ['/plant-relations', false],
      ['/settings/locations', false],
      ['/locations-other', false]
    ] as const)(
      'evaluates locations.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const locationsItem = NAVIGATION_ITEMS.find(
          (item) => item.id === 'locations'
        );

        const result = locationsItem?.isMatch(pathname);

        expect(result).toBe(expectedResult);
      }
    );

    it.each([
      ['/reminders', true],
      ['/reminders/', true],
      ['/reminders/x', true],
      ['/', false],
      ['/locations', false],
      ['/remindersx', false]
    ] as const)(
      'evaluates reminders.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const remindersItem = NAVIGATION_ITEMS.find(
          (item) => item.id === 'reminders'
        );

        expect(remindersItem?.isMatch(pathname)).toBe(expectedResult);
      }
    );

    it.each([
      ['/seeds', true],
      ['/seeds/', true],
      ['/seeds/x', true],
      ['/', false],
      ['/plants', false],
      ['/seedsx', false]
    ] as const)(
      'evaluates seeds.isMatch(%s) to %s',
      (pathname, expectedResult) => {
        const seedsItem = NAVIGATION_ITEMS.find((item) => item.id === 'seeds');

        expect(seedsItem?.isMatch(pathname)).toBe(expectedResult);
      }
    );
  });

  it.each([
    ['/cultivation-log', true],
    ['/cultivation-log/', true],
    ['/cultivation-log/x', true],
    ['/cultivation', false],
    ['/cultivation-logx', false]
  ])('evaluates cultivationLog.isMatch(%s) to %s', (pathname, expected) => {
    const item = NAVIGATION_ITEMS.find(
      (entry) => entry.id === 'cultivationLog'
    );

    expect(item?.isMatch(pathname)).toBe(expected);
  });
});
