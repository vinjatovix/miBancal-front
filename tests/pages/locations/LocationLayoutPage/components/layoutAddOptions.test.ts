import { describe, expect, it } from 'vitest';

import { GROWING_SPACE_KINDS } from '../../../../../src/components/beds/BedForm/growingSpaceProfiles';
import {
  ADD_MENU_GROUPS,
  ADD_OPTION_LABEL_KEYS,
  type AddOption
} from '../../../../../src/pages/locations/LocationLayoutPage/components/layoutAddOptions';

describe('layoutAddOptions', () => {
  it('defines the expected menu groups in order', () => {
    const expectedGroupIds = ['growing-spaces', 'structures'];
    const actualGroupIds = ADD_MENU_GROUPS.map((group) => group.id);

    expect(actualGroupIds).toEqual(expectedGroupIds);
  });

  it('configures growing-spaces group with label and options', () => {
    const group = ADD_MENU_GROUPS[0];

    expect(group.id).toBe('growing-spaces');
    expect(group.labelKey).toBe('bed.layout.add_menu.group_growing_spaces');
    expect(group.options).toEqual(['bed', 'container', 'seedbed']);
  });

  it('configures structures group with label and options', () => {
    const group = ADD_MENU_GROUPS[1];

    expect(group.id).toBe('structures');
    expect(group.labelKey).toBe('bed.layout.add_menu.group_structures');
    expect(group.options).toEqual(['greenhouse']);
  });

  it('matches growing-spaces options exactly with GROWING_SPACE_KINDS', () => {
    const growingSpacesGroup = ADD_MENU_GROUPS[0];

    expect(growingSpacesGroup.options).toEqual(GROWING_SPACE_KINDS);
  });

  it.each([
    ['bed', 'bed.layout.add_menu.option.bed'],
    ['container', 'bed.layout.add_menu.option.container'],
    ['seedbed', 'bed.layout.add_menu.option.seedbed'],
    ['greenhouse', 'bed.layout.add_menu.option.greenhouse']
  ] as const)(
    'provides label key for option %s',
    (option: AddOption, expectedKey) => {
      const key = ADD_OPTION_LABEL_KEYS[option];

      expect(key).toBe(expectedKey);
    }
  );
});
