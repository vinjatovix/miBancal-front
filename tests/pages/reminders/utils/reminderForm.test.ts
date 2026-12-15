import { describe, expect, it } from 'vitest';

import {
  initialReminderFormValues,
  reminderFormValuesFromView,
  toCreateRequest,
  toStatusRequest,
  toUpdateRequest,
  validateDismissReason,
  validateReminderForm,
  withBed,
  withCrop,
  withTarget,
  type CompleteReminderFormValues,
  type ReminderFormValues,
  type ReminderSelectionTarget
} from '../../../../src/pages/reminders/utils/reminderForm';
import { toReminderView } from '../../../../src/pages/reminders/utils/reminderView';
import {
  buildCropReminder,
  buildReminder,
  REMINDER_BED_ID,
  REMINDER_CROP_ID,
  REMINDER_ID
} from '../../../fixtures/reminders/buildReminder';
import {
  buildCropGroup,
  buildCropOption
} from '../../../fixtures/reminders/buildCropOption';
import { SECOND_TOMATO_CROP_ID } from '../../../fixtures/reminders/buildGardenBed';
import { UNKNOWN_TYPE_REMINDER } from '../../../fixtures/reminders/unknownValueReminders';

const TODAY = '2026-12-09';

const TOMATOES = buildCropGroup([
  buildCropOption(),
  buildCropOption({ id: SECOND_TOMATO_CROP_ID, position: { x: 10, y: 40 } })
]);

const SELECTION: ReminderSelectionTarget = {
  bedId: REMINDER_BED_ID,
  bedName: 'Bancal Sur',
  plantInstanceIds: [SECOND_TOMATO_CROP_ID, REMINDER_CROP_ID],
  plantNames: ['tomate', 'tomate'],
  skippedCount: 1
};

function complete(
  overrides: Partial<ReminderFormValues> = {}
): CompleteReminderFormValues {
  return { ...filled(overrides), type: 'watering' };
}

function filled(
  overrides: Partial<ReminderFormValues> = {}
): ReminderFormValues {
  return {
    ...initialReminderFormValues(TODAY),
    bedId: REMINDER_BED_ID,
    type: 'watering',
    ...overrides
  };
}

describe('initialReminderFormValues', () => {
  it('starts today for the whole bed with nothing chosen', () => {
    expect(initialReminderFormValues(TODAY)).toEqual({
      target: 'bed',
      bedId: '',
      cropKey: '',
      plantInstanceId: '',
      selectedIds: [],
      type: '',
      scheduledDate: TODAY,
      notes: ''
    });
  });

  it('starts from the plants selected on the layout', () => {
    expect(initialReminderFormValues(TODAY, SELECTION)).toMatchObject({
      target: 'selection',
      bedId: REMINDER_BED_ID,
      selectedIds: SELECTION.plantInstanceIds
    });
  });
});

describe('withBed, withTarget and withCrop', () => {
  it('clears the crop and the plant when the bed changes', () => {
    const values = filled({
      target: 'plant',
      cropKey: TOMATOES.key,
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
    const values = filled({
      target: 'plant',
      cropKey: TOMATOES.key,
      plantInstanceId: REMINDER_CROP_ID
    });

    expect(withTarget(values, 'crop')).toEqual({
      ...values,
      target: 'crop',
      plantInstanceId: ''
    });
  });

  it('clears the plant when the crop changes', () => {
    const values = filled({
      target: 'plant',
      cropKey: TOMATOES.key,
      plantInstanceId: REMINDER_CROP_ID
    });

    expect(withCrop(values, 'other-crop')).toEqual({
      ...values,
      cropKey: 'other-crop',
      plantInstanceId: ''
    });
  });
});

describe('validateReminderForm when creating', () => {
  const mode = {
    kind: 'create',
    id: REMINDER_ID,
    cropGroups: [TOMATOES]
  } as const;

  it('requires bed, type and day', () => {
    const result = validateReminderForm(
      { ...initialReminderFormValues(TODAY), scheduledDate: '' },
      mode
    );

    expect(result).toEqual({
      ok: false,
      errors: { bedId: 'required', type: 'required', scheduledDate: 'required' }
    });
  });

  it.each([
    ['one crop', filled({ target: 'crop' })],
    [
      'one plant with nonexistent crop',
      filled({ target: 'plant', cropKey: 'gone' })
    ]
  ])('requires a crop of the bed when selecting %s', (_case, values) => {
    expect(validateReminderForm(values, mode)).toEqual({
      ok: false,
      errors: { cropKey: 'required' }
    });
  });

  it('accepts a bed reminder without crop selection', () => {
    expect(validateReminderForm(filled(), mode).ok).toBe(true);
  });

  it.each([
    ['none is chosen', ''],
    ['it belongs to another crop', 'another-crop']
  ])(
    'requires a plant of the chosen crop when %s',
    (_case, plantInstanceId) => {
      expect(
        validateReminderForm(
          filled({
            target: 'plant',
            cropKey: TOMATOES.key,
            plantInstanceId
          }),
          mode
        )
      ).toEqual({ ok: false, errors: { plantInstanceId: 'required' } });
    }
  );

  it('rejects a day that is not a calendar date', () => {
    expect(
      validateReminderForm(filled({ scheduledDate: '2026-02-30' }), mode)
    ).toEqual({
      ok: false,
      errors: { scheduledDate: 'invalidDate' }
    });
  });

  it.each([
    ['only spaces as no notes', '   ', undefined],
    ['1000 characters', 'a'.repeat(1000), 'a'.repeat(1000)],
    ['trimmed notes', '  Regar al alba  ', 'Regar al alba']
  ])('accepts %s', (_case, notes, expected) => {
    const result = validateReminderForm(filled({ notes }), mode);
    const request =
      result.ok && result.kind === 'create' ? result.request : undefined;

    expect(request?.notes).toBe(expected);
  });

  it('rejects notes over 1000 characters', () => {
    expect(
      validateReminderForm(filled({ notes: 'a'.repeat(1001) }), mode)
    ).toEqual({
      ok: false,
      errors: { notes: 'notesTooLong' }
    });
  });

  it('builds the create request with the given id', () => {
    expect(validateReminderForm(filled(), mode)).toEqual({
      ok: true,
      kind: 'create',
      request: {
        id: REMINDER_ID,
        scope: 'bed',
        bedId: REMINDER_BED_ID,
        type: 'watering',
        scheduledDate: TODAY
      }
    });
  });
});

describe('toCreateRequest', () => {
  const groups = [TOMATOES];

  it('omits the plants for the whole bed', () => {
    expect(
      toCreateRequest(
        complete({ cropKey: TOMATOES.key, plantInstanceId: REMINDER_CROP_ID }),
        REMINDER_ID,
        groups
      )
    ).not.toHaveProperty('plantInstanceIds');
  });

  it('sends every living plant of the chosen crop, in the group order', () => {
    expect(
      toCreateRequest(
        complete({ target: 'crop', cropKey: TOMATOES.key, notes: 'Al alba' }),
        REMINDER_ID,
        groups
      )
    ).toEqual({
      id: REMINDER_ID,
      scope: 'crops',
      bedId: REMINDER_BED_ID,
      plantInstanceIds: [REMINDER_CROP_ID, SECOND_TOMATO_CROP_ID],
      type: 'watering',
      scheduledDate: TODAY,
      notes: 'Al alba'
    });
  });

  it('sends a set of one for one plant', () => {
    expect(
      toCreateRequest(
        complete({
          target: 'plant',
          cropKey: TOMATOES.key,
          plantInstanceId: SECOND_TOMATO_CROP_ID
        }),
        REMINDER_ID,
        groups
      )
    ).toMatchObject({
      scope: 'crops',
      plantInstanceIds: [SECOND_TOMATO_CROP_ID]
    });
  });

  it('sends the layout selection as it came', () => {
    expect(
      toCreateRequest(
        { ...initialReminderFormValues(TODAY, SELECTION), type: 'pruning' },
        REMINDER_ID,
        []
      )
    ).toMatchObject({
      scope: 'crops',
      bedId: REMINDER_BED_ID,
      plantInstanceIds: SELECTION.plantInstanceIds
    });
  });
});

describe('validateReminderForm when editing', () => {
  const view = toReminderView(
    buildCropReminder({
      scheduledDate: '2026-12-10',
      notes: 'Regar por la mañana'
    })
  );
  const mode = { kind: 'edit', view } as const;

  it('starts from the reminder values', () => {
    expect(reminderFormValuesFromView(view)).toEqual({
      target: 'selection',
      bedId: REMINDER_BED_ID,
      cropKey: '',
      plantInstanceId: '',
      selectedIds: [REMINDER_CROP_ID],
      type: 'watering',
      scheduledDate: '2026-12-10',
      notes: 'Regar por la mañana'
    });
  });

  it('reports no change without a request', () => {
    expect(
      validateReminderForm(reminderFormValuesFromView(view), mode)
    ).toEqual({
      ok: true,
      kind: 'unchanged'
    });
  });

  it('sends only the changed fields', () => {
    const values = {
      ...reminderFormValuesFromView(view),
      scheduledDate: '2026-12-12',
      type: 'pruning' as const
    };

    expect(validateReminderForm(values, mode)).toEqual({
      ok: true,
      kind: 'edit',
      request: { scheduledDate: '2026-12-12', type: 'pruning' }
    });
  });

  it('clears the notes with null', () => {
    const values = { ...reminderFormValuesFromView(view), notes: '  ' };

    expect(toUpdateRequest(values, view)).toEqual({ notes: null });
  });

  it('never includes the type in update request for a locked reminder', () => {
    const locked = { ...view, isTypeLocked: true };
    const values = {
      ...reminderFormValuesFromView(locked),
      type: 'pruning' as const
    };

    expect(toUpdateRequest(values, locked)).toEqual({});
  });

  it('treats editing only the type of a locked reminder as unchanged', () => {
    const locked = { ...view, isTypeLocked: true };
    const values = {
      ...reminderFormValuesFromView(locked),
      type: 'pruning' as const
    };

    expect(
      validateReminderForm(values, { kind: 'edit', view: locked })
    ).toEqual({
      ok: true,
      kind: 'unchanged'
    });
  });

  it('keeps an unknown type unless the user picks one', () => {
    const unknown = toReminderView(UNKNOWN_TYPE_REMINDER);
    const values = reminderFormValuesFromView(unknown);

    expect(values.type).toBe('');
    expect(
      validateReminderForm(values, { kind: 'edit', view: unknown })
    ).toEqual({
      ok: true,
      kind: 'unchanged'
    });
  });

  it('validates the day and the notes', () => {
    const values = {
      ...reminderFormValuesFromView(view),
      scheduledDate: '',
      notes: 'a'.repeat(1001)
    };

    expect(validateReminderForm(values, mode)).toEqual({
      ok: false,
      errors: { scheduledDate: 'required', notes: 'notesTooLong' }
    });
  });

  it('adds notes to a reminder that had none', () => {
    const plain = toReminderView(buildReminder());
    const values = { ...reminderFormValuesFromView(plain), notes: 'Nuevo' };

    expect(toUpdateRequest(values, plain)).toEqual({ notes: 'Nuevo' });
  });

  describe('validateDismissReason', () => {
    it.each([
      ['empty string', ''],
      ['whitespace only', '   ']
    ])('accepts %s as undefined reason', (_label, text) => {
      const result = validateDismissReason(text);

      expect(result).toEqual({ ok: true, reason: undefined });
    });

    it('trims and accepts reason up to 200 characters', () => {
      const text = '  Motivo justificado  ';

      const result = validateDismissReason(text);

      expect(result).toEqual({ ok: true, reason: 'Motivo justificado' });
    });

    it('rejects reason exceeding 200 characters', () => {
      const text = 'a'.repeat(201);

      const result = validateDismissReason(text);

      expect(result).toEqual({ ok: false, error: 'reasonTooLong' });
    });
  });

  describe('toStatusRequest', () => {
    it('creates completed status request', () => {
      const request = toStatusRequest('complete');

      expect(request).toEqual({ status: 'completed' });
    });

    it('creates dismissed status request without reason', () => {
      const request = toStatusRequest('dismiss');

      expect(request).toEqual({ status: 'dismissed' });
    });

    it('creates dismissed status request with reason', () => {
      const request = toStatusRequest('dismiss', 'Ya no es necesario');

      expect(request).toEqual({
        status: 'dismissed',
        dismissedReason: 'Ya no es necesario'
      });
    });

    it('creates pending status request for reopen', () => {
      const request = toStatusRequest('reopen');

      expect(request).toEqual({ status: 'pending' });
    });
  });
});
