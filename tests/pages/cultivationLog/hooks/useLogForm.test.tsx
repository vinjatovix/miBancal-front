import { act, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import {
  useLogForm,
  type LogFormOptions
} from '../../../../src/pages/cultivationLog/hooks/useLogForm';
import {
  getCultivationLogEntry,
  recordCultivationLogEntry
} from '../../../../src/services/cultivationLog.service';
import { ApiError } from '../../../../src/shared/errors/ApiError';
import { NetworkError } from '../../../../src/shared/errors/NetworkError';
import { toastStore } from '../../../../src/shared/toast/toastStore';
import { LOG_TYPES } from '../../../../src/types/CultivationLog/cultivationLogValues';
import {
  buildWateringEntry,
  LOG_BED_ID,
  logEntryId
} from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogIndex } from '../../../fixtures/cultivationLog/buildLogGarden';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';
import { signInLogUser } from '../cultivationLogHookHarness';

vi.mock('../../../../src/services/cultivationLog.service', () => ({
  recordCultivationLogEntry: vi.fn(),
  deleteCultivationLogEntry: vi.fn(),
  getLogDeletionPreview: vi.fn(),
  getCultivationLogEntry: vi.fn()
}));

const mockedRecord = vi.mocked(recordCultivationLogEntry);
const mockedRead = vi.mocked(getCultivationLogEntry);

const LOST = new NetworkError(new TypeError('offline'));

function apiError(status: number, errors?: Record<string, string>) {
  return new ApiError('server text', status, errors);
}

function toastMessages(): string[] {
  return toastStore.getSnapshot().map((toast) => toast.message);
}

function sentIds(): string[] {
  return mockedRecord.mock.calls.map(([request]) => request.id);
}

function fillWatering(result: FormResult) {
  act(() =>
    result.current.change({ bedId: LOG_BED_ID, type: 'watering', liters: '' })
  );
}

type FormResult = { current: ReturnType<typeof useLogForm> };

function renderForm(overrides: Partial<LogFormOptions> = {}) {
  const onSaved = vi.fn();
  const result: FormResult = { current: undefined as never };
  const controls: { setToday?: (today: string) => void } = {};
  function Probe() {
    const [today, setToday] = useState(overrides.today ?? '2026-12-09');
    controls.setToday = setToday;
    result.current = useLogForm({
      cropsById: buildLogIndex().cropsById,
      categoryOf: () => undefined,
      onSaved,
      ...overrides,
      today
    });
    return null;
  }
  renderWithProviders(<Probe />);
  return {
    result,
    onSaved,
    setToday: (today: string) => act(() => controls.setToday?.(today))
  };
}

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve: (value: T) => resolve(value) };
}

beforeEach(() => {
  vi.clearAllMocks();
  toastStore.clearToasts();
  signInLogUser();
});

describe('useLogForm', () => {
  it('records the entry with the id it got when it opened', async () => {
    mockedRecord
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(buildWateringEntry());
    const { result, onSaved } = renderForm();
    act(() => result.current.change({ bedId: LOG_BED_ID, type: 'watering' }));

    await act(() => result.current.submit());
    await act(() => result.current.submit());

    const [first, second] = mockedRecord.mock.calls.map(([request]) => request);
    expect(first.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(second.id).toBe(first.id);
    expect(onSaved).toHaveBeenCalledWith(buildWateringEntry());
  });

  it('asks nothing while the form has errors and focuses them', async () => {
    const { result } = renderForm();
    const request = result.current.focusRequest;

    await act(() => result.current.submit());

    expect(mockedRecord).not.toHaveBeenCalled();
    expect(result.current.errors).toEqual({
      bedId: 'required',
      type: 'required'
    });
    expect(result.current.focusRequest).toBe(request + 1);
  });

  it('clears only the error of the corrected field', async () => {
    const { result } = renderForm();
    await act(() => result.current.submit());

    act(() => result.current.change({ bedId: LOG_BED_ID }));

    expect(result.current.errors).toEqual({ type: 'required' });
  });

  it('sends one request while it is saving', async () => {
    const pending = deferred<ReturnType<typeof buildWateringEntry>>();
    mockedRecord.mockReturnValue(pending.promise);
    const { result } = renderForm();
    act(() => result.current.change({ bedId: LOG_BED_ID, type: 'watering' }));

    let saving: Promise<void> = Promise.resolve();
    act(() => {
      saving = result.current.submit();
    });
    await act(() => result.current.submit());

    expect(result.current.isSaving).toBe(true);
    expect(mockedRecord).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve(buildWateringEntry());
      await saving;
    });
    expect(result.current.isSaving).toBe(false);
  });

  it('keeps every value after a failure and tells it', async () => {
    mockedRecord.mockRejectedValue(new Error('offline'));
    const { result } = renderForm();
    act(() =>
      result.current.change({
        bedId: LOG_BED_ID,
        type: 'watering',
        liters: '3',
        notes: 'Al atardecer'
      })
    );
    const written = result.current.values;

    await act(() => result.current.submit());

    expect(result.current.values).toEqual(written);
    await waitFor(() =>
      expect(toastStore.getSnapshot().map((toast) => toast.message)).toContain(
        'No hemos podido guardar la labor.'
      )
    );
  });

  it('moves the limit of the future with the local day', async () => {
    mockedRecord.mockResolvedValue(buildWateringEntry());
    const { result, setToday } = renderForm();
    act(() =>
      result.current.change({
        bedId: LOG_BED_ID,
        type: 'watering',
        date: '2026-12-10'
      })
    );
    await act(() => result.current.submit());
    expect(result.current.errors).toEqual({ date: 'futureDate' });

    setToday('2026-12-10');
    await act(() => result.current.submit());

    expect(mockedRecord).toHaveBeenCalledTimes(1);
  });

  it('shows the errors of the server next to their fields and names them', async () => {
    mockedRecord.mockRejectedValue(
      apiError(400, { 'details.amountLiters': 'x', date: 'y' })
    );
    const { result } = renderForm();
    fillWatering(result);
    const request = result.current.focusRequest;

    await act(() => result.current.submit());

    expect(result.current.errors).toEqual({
      date: { server: 'Revisa el día: no puede ser futuro.' },
      liters: { server: 'Revisa el número: tiene que ser mayor que 0.' }
    });
    expect(result.current.focusRequest).toBe(request + 1);
    expect(toastMessages()).toContain('Revisa estos datos: día y litros.');
    expect(mockedRead).not.toHaveBeenCalled();
  });

  it('clears the rejected way of preparing the soil when it changes', async () => {
    mockedRecord.mockRejectedValue(apiError(400, { 'details.method': 'x' }));
    const { result } = renderForm();
    fillWatering(result);
    act(() =>
      result.current.change({
        type: LOG_TYPES.soilPreparation,
        soilMethod: 'digging'
      })
    );

    await act(() => result.current.submit());

    expect(result.current.errors).toEqual({
      soilMethod: { server: 'Revisa el modo elegido.' }
    });
    expect(toastMessages()).toContain('Revisa estos datos: modo.');

    act(() => result.current.change({ soilMethod: 'raking' }));

    expect(result.current.errors).toEqual({});
  });

  it('gives a general warning when the server names no known field', async () => {
    mockedRecord.mockRejectedValue(apiError(400, { colour: 'x' }));
    const { result } = renderForm();
    fillWatering(result);

    await act(() => result.current.submit());

    expect(result.current.errors).toEqual({});
    expect(toastMessages()).toContain('Revisa los datos de la labor.');
  });

  it('tells the bed is gone next to it', async () => {
    mockedRecord.mockRejectedValue(apiError(404));
    const { result } = renderForm();
    fillWatering(result);

    await act(() => result.current.submit());

    expect(result.current.errors).toEqual({
      bedId: { server: 'Ese bancal ya no está disponible. Elige otro.' }
    });
    expect(toastMessages()).toContain(
      'Ese bancal ya no está disponible. Elige otro.'
    );
  });

  it('keeps the id of an attempt without answer and says so', async () => {
    mockedRecord
      .mockRejectedValueOnce(LOST)
      .mockResolvedValueOnce(buildWateringEntry());
    const { result, onSaved } = renderForm();
    fillWatering(result);

    await act(() => result.current.submit());

    expect(toastMessages()).toContain(
      'No sabemos si la labor se ha guardado. Vuelve a guardar: no se duplicará.'
    );
    await act(() => result.current.submit());
    const [first, second] = sentIds();
    expect(second).toBe(first);
    expect(onSaved).toHaveBeenCalledWith(buildWateringEntry());
  });

  it.each([
    ['a rejection', apiError(400, { date: 'x' })],
    ['a missing place', apiError(404)]
  ])(
    'reads the entry of an attempt without answer before showing %s',
    async (_case, error) => {
      mockedRecord.mockRejectedValueOnce(LOST).mockRejectedValueOnce(error);
      mockedRead.mockResolvedValue(
        buildWateringEntry({ id: logEntryId(1), details: undefined })
      );
      const { result, onSaved } = renderForm();
      fillWatering(result);

      await act(() => result.current.submit());
      await act(() => result.current.submit());

      expect(mockedRead).toHaveBeenCalledWith(sentIds()[0]);
      expect(onSaved).toHaveBeenCalledTimes(1);
      expect(result.current.errors).toEqual({});
    }
  );

  it('shows the original error when the entry of that attempt does not exist', async () => {
    mockedRecord
      .mockRejectedValueOnce(LOST)
      .mockRejectedValueOnce(apiError(404));
    mockedRead.mockRejectedValue(apiError(404));
    const { result, onSaved } = renderForm();
    fillWatering(result);

    await act(() => result.current.submit());
    await act(() => result.current.submit());

    expect(onSaved).not.toHaveBeenCalled();
    expect(result.current.errors).toEqual({
      bedId: { server: 'Ese bancal ya no está disponible. Elige otro.' }
    });
  });

  it('keeps the id and repeats the warning of an entry recorded with other data', async () => {
    mockedRecord.mockRejectedValue(apiError(409));
    mockedRead.mockResolvedValue(buildWateringEntry({ notes: 'Otra cosa' }));
    const { result, onSaved } = renderForm();
    fillWatering(result);
    const written = result.current.values;

    await act(() => result.current.submit());
    act(() => toastStore.clearToasts());
    await act(() => result.current.submit());

    const [first, second] = sentIds();
    expect(second).toBe(first);
    expect(onSaved).not.toHaveBeenCalled();
    expect(result.current.values).toEqual(written);
    expect(toastMessages()).toEqual([
      'La labor ya se anotó con los datos de antes. Para cambiarla, bórrala y anótala otra vez.'
    ]);
  });

  it('keeps the id when the entry of a conflict cannot be read', async () => {
    mockedRecord
      .mockRejectedValueOnce(apiError(409))
      .mockResolvedValueOnce(buildWateringEntry());
    mockedRead.mockRejectedValue(apiError(500));
    const { result, onSaved } = renderForm();
    fillWatering(result);

    await act(() => result.current.submit());

    expect(onSaved).not.toHaveBeenCalled();
    expect(toastMessages()).toContain(
      'No hemos podido guardar la labor. Vuelve a guardar.'
    );
    await act(() => result.current.submit());
    const [first, second] = sentIds();
    expect(second).toBe(first);
    expect(onSaved).toHaveBeenCalledWith(buildWateringEntry());
  });

  it.each([
    ['a conflict it could not check', apiError(409)],
    ['a rejection it could not check', apiError(400, { date: 'x' })]
  ])(
    'still reads the entry of an attempt without answer after %s',
    async (_case, error) => {
      mockedRecord
        .mockRejectedValueOnce(LOST)
        .mockRejectedValueOnce(error)
        .mockRejectedValueOnce(apiError(400, { date: 'x' }));
      mockedRead
        .mockRejectedValueOnce(apiError(500))
        .mockResolvedValueOnce(
          buildWateringEntry({ id: logEntryId(1), details: undefined })
        );
      const { result, onSaved } = renderForm();
      fillWatering(result);

      await act(() => result.current.submit());
      await act(() => result.current.submit());
      expect(onSaved).not.toHaveBeenCalled();
      await act(() => result.current.submit());

      expect(mockedRead).toHaveBeenCalledTimes(2);
      expect(onSaved).toHaveBeenCalledTimes(1);
      expect(result.current.errors).toEqual({});
    }
  );

  it('takes a new id when its id belongs to another entry', async () => {
    mockedRecord
      .mockRejectedValueOnce(apiError(409))
      .mockResolvedValueOnce(buildWateringEntry());
    mockedRead.mockRejectedValue(apiError(404));
    const { result } = renderForm();
    fillWatering(result);
    const written = result.current.values;

    await act(() => result.current.submit());

    expect(result.current.values).toEqual(written);
    expect(toastMessages()).toContain(
      'No hemos podido guardar la labor. Vuelve a guardar.'
    );
    await act(() => result.current.submit());
    const [first, second] = sentIds();
    expect(second).not.toBe(first);
    expect(second).toMatch(/^[0-9a-f-]{36}$/);
  });
});
