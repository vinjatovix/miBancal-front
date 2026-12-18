import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import LayoutAddPanel from '../../../../../src/pages/locations/LocationLayoutPage/components/LayoutAddPanel';
import type {
  GreenhouseCreation,
  GreenhouseSubmitResult
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/useGreenhouseCreation';

const REQUEST_ID = '66666666-6666-4666-8666-666666666669';
const NORTE = { name: 'Norte', width: 600, height: 300 };

const CLOSE_TRIGGERS: ReadonlyArray<
  readonly [string, (user: UserEvent) => Promise<void>]
> = [
  [
    'the close button',
    (user) =>
      user.click(
        screen.getByRole('button', { name: 'Cerrar panel de creación' })
      )
  ],
  [
    'the overlay',
    (user) => user.click(screen.getByRole('button', { name: 'Cerrar panel' }))
  ],
  ['Escape', (user) => user.keyboard('{Escape}')]
];

function deferredResult() {
  let resolve: (result: GreenhouseSubmitResult) => void = () => undefined;
  const promise = new Promise<GreenhouseSubmitResult>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

function buildCreation(
  result: GreenhouseSubmitResult,
  overrides: Partial<GreenhouseCreation> = {}
): GreenhouseCreation {
  return {
    error: null,
    invalidFields: [],
    submitting: false,
    reset: vi.fn(),
    submit: vi.fn().mockResolvedValue(result),
    ...overrides
  };
}

function renderPanel(
  greenhouseCreation: GreenhouseCreation,
  panel: 'greenhouse' | null = 'greenhouse'
) {
  const onClose = vi.fn();
  const view = render(
    <LayoutAddPanel
      panel={panel}
      locationId="loc-1"
      greenhouseCreation={greenhouseCreation}
      onClose={onClose}
      onBedCreated={vi.fn()}
    />
  );
  return { ...view, onClose };
}

afterEach(() => {
  vi.restoreAllMocks();
});

async function submitNorte() {
  const user = userEvent.setup();
  const dialog = screen.getByRole('dialog', { name: 'Nuevo invernadero' });
  await user.type(within(dialog).getByLabelText('Nombre'), 'Norte');
  await user.type(within(dialog).getByLabelText('Ancho (cm)'), '600');
  await user.type(within(dialog).getByLabelText('Largo (cm)'), '300');
  await user.click(within(dialog).getByRole('button', { name: 'Crear' }));
}

describe('LayoutAddPanel greenhouse', () => {
  it('shows no form and no overlay while no option is chosen', () => {
    renderPanel(buildCreation('closed'), null);

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Cerrar panel' })
    ).not.toBeInTheDocument();
  });

  it.each(CLOSE_TRIGGERS)(
    'keeps the panel open with %s while the creation runs',
    async (_trigger, close) => {
      const creation = buildCreation('kept', { submitting: true });
      const { onClose } = renderPanel(creation);

      await close(userEvent.setup());

      expect(onClose).toHaveBeenCalledTimes(0);
      expect(creation.reset).toHaveBeenCalledTimes(0);
    }
  );

  it('closes the panel when the creation finishes', async () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce(REQUEST_ID);
    const creation = buildCreation('closed');
    const { onClose } = renderPanel(creation);

    await submitNorte();

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(creation.submit).toHaveBeenCalledWith(NORTE, REQUEST_ID);
  });

  it('keeps the panel open when the creation is rejected', async () => {
    const pending = deferredResult();
    const creation = buildCreation('kept', {
      submit: vi.fn().mockReturnValue(pending.promise)
    });
    const { onClose } = renderPanel(creation);
    await submitNorte();
    await waitFor(() => expect(creation.submit).toHaveBeenCalledTimes(1));

    await act(async () => {
      pending.resolve('kept');
      await pending.promise;
    });

    expect(onClose).toHaveBeenCalledTimes(0);
  });

  it('retries with the same request id after a rejection', async () => {
    vi.spyOn(crypto, 'randomUUID').mockReturnValueOnce(REQUEST_ID);
    const creation = buildCreation('kept');
    renderPanel(creation);
    await submitNorte();
    await waitFor(() => expect(creation.submit).toHaveBeenCalledTimes(1));

    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Crear' }));

    await waitFor(() => expect(creation.submit).toHaveBeenCalledTimes(2));
    expect(creation.submit).toHaveBeenNthCalledWith(1, NORTE, REQUEST_ID);
    expect(creation.submit).toHaveBeenNthCalledWith(2, NORTE, REQUEST_ID);
  });

  it('shows the creation error and the rejected field', () => {
    renderPanel(
      buildCreation('kept', {
        error: 'No hay conexión.',
        invalidFields: ['width']
      })
    );

    expect(screen.getByRole('alert')).toHaveTextContent('No hay conexión.');
    expect(screen.getByLabelText('Ancho (cm)')).toHaveAccessibleDescription(
      'Escribe un ancho mayor que 0.'
    );
  });

  it('disables creating while the request runs', () => {
    renderPanel(buildCreation('kept', { submitting: true }));

    expect(screen.getByRole('button', { name: 'Crear' })).toBeDisabled();
  });

  it.each([
    ...CLOSE_TRIGGERS,
    [
      'Cancelar',
      (user: UserEvent) =>
        user.click(screen.getByRole('button', { name: 'Cancelar' }))
    ] as const
  ])(
    'clears the creation result when the panel is closed with %s',
    async (_trigger, close) => {
      const creation = buildCreation('closed');
      const { onClose } = renderPanel(creation);

      await close(userEvent.setup());

      expect(creation.reset).toHaveBeenCalledTimes(1);
      expect(onClose).toHaveBeenCalledTimes(1);
    }
  );
});
