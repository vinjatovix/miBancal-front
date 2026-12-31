import { describe, expect, it } from 'vitest';

import {
  REMINDER_TARGETS,
  initialReminderFormValues,
  reminderTypesFor,
  withBed,
  withCrop,
  withTarget
} from '../../../../src/pages/reminders/utils/reminderFormValues';
import { REMINDER_TYPES } from '../../../../src/types/Reminder/Reminder';
import {
  REMINDER_BED_ID,
  REMINDER_CROP_ID
} from '../../../fixtures/reminders/buildReminder';
import {
  buildReminderFormValues,
  REMINDER_FORM_TODAY,
  REMINDER_SELECTION
} from '../../../fixtures/reminders/buildReminderFormValues';

const CROP_KEY = 'tomato-cherry';

describe('initialReminderFormValues', () => {
  it('starts today for the whole bed with nothing chosen', () => {
    expect(initialReminderFormValues(REMINDER_FORM_TODAY)).toEqual({
      target: REMINDER_TARGETS.bed,
      bedId: '',
      cropKey: '',
      plantInstanceId: '',
      selectedIds: [],
      type: '',
      scheduledDate: REMINDER_FORM_TODAY,
      notes: ''
    });
  });

  it('starts from the plants selected on the layout', () => {
    expect(
      initialReminderFormValues(REMINDER_FORM_TODAY, REMINDER_SELECTION)
    ).toMatchObject({
      target: REMINDER_TARGETS.selection,
      bedId: REMINDER_BED_ID,
      selectedIds: REMINDER_SELECTION.plantInstanceIds
    });
  });
});

describe('reminderTypesFor', () => {
  it('offers the fourteen types for a whole bed', () => {
    const types = reminderTypesFor(REMINDER_TARGETS.bed);

    expect(types).toHaveLength(14);
    expect(types).toEqual(Object.values(REMINDER_TYPES));
  });

  it.each([
    REMINDER_TARGETS.crop,
    REMINDER_TARGETS.plant,
    REMINDER_TARGETS.selection
  ])('offers every type but sowing for a %s', (target) => {
    const types = reminderTypesFor(target);

    expect(types).toHaveLength(13);
    expect(types).not.toContain(REMINDER_TYPES.sowing);
  });
});

describe('withBed, withTarget and withCrop', () => {
  it.each([
    ['clears sowing', REMINDER_TYPES.sowing, ''],
    ['keeps weeding', REMINDER_TYPES.weeding, REMINDER_TYPES.weeding]
  ])('%s when the target changes to a crop', (_case, type, expected) => {
    expect(
      withTarget(buildReminderFormValues({ type }), REMINDER_TARGETS.crop).type
    ).toBe(expected);
  });

  it('clears the crop and the plant when the bed changes', () => {
    const values = buildReminderFormValues({
      target: REMINDER_TARGETS.plant,
      cropKey: CROP_KEY,
      plantInstanceId: REMINDER_CROP_ID
    });

    expect(withBed(values, 'other-bed')).toEqual({
      ...values,
      bedId: 'other-bed',
      cropKey: '',
      plantInstanceId: ''
    });
  });

  it('keeps the crop but clears the plant when the target changes', () => {
    const values = buildReminderFormValues({
      target: REMINDER_TARGETS.plant,
      cropKey: CROP_KEY,
      plantInstanceId: REMINDER_CROP_ID
    });

    expect(withTarget(values, REMINDER_TARGETS.crop)).toEqual({
      ...values,
      target: REMINDER_TARGETS.crop,
      plantInstanceId: ''
    });
  });

  it('clears the plant when the crop changes', () => {
    const values = buildReminderFormValues({
      target: REMINDER_TARGETS.plant,
      cropKey: CROP_KEY,
      plantInstanceId: REMINDER_CROP_ID
    });

    expect(withCrop(values, 'other-crop')).toEqual({
      ...values,
      cropKey: 'other-crop',
      plantInstanceId: ''
    });
  });
});
