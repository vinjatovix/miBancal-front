import { act, fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import CropDetailsCard, {
  type CropDetailsCardProps
} from '../../../../../src/components/beds/layout/CropDetailsCard/CropDetailsCard';
import { CROP_DETAILS_STATUSES } from '../../../../../src/components/beds/layout/CropDetailsCard/cropDetailsTypes';
import { ApiError } from '../../../../../src/shared/errors/ApiError';
import { renderWithProviders } from '../../../../test-utils/renderWithProviders';

const TODAY = '2026-12-25';
const SPINNER_DELAY_MS = 400;
const LOADING = 'Cargando los datos del cultivo…';

function renderCard({
  sowingDay = {},
  ...overrides
}: Partial<Omit<CropDetailsCardProps, 'sowingDay'>> & {
  sowingDay?: Partial<CropDetailsCardProps['sowingDay']>;
} = {}) {
  const props: CropDetailsCardProps = {
    cropCount: 3,
    status: CROP_DETAILS_STATUSES.ready,
    error: null,
    onRetry: vi.fn(),
    sowingDay: {
      value: '2026-12-04',
      isMixed: false,
      error: undefined,
      onChange: vi.fn(),
      ...sowingDay
    },
    today: TODAY,
    isSaving: false,
    canApply: true,
    onApply: vi.fn(),
    ...overrides
  };
  renderWithProviders(<CropDetailsCard {...props} />);
  return props;
}

const dayField = () => screen.getByLabelText('Día de siembra');
const applyButton = () => screen.getByRole('button', { name: 'Aplicar' });

afterEach(() => {
  vi.useRealTimers();
});

describe('CropDetailsCard', () => {
  it.each([
    [1, '1 cultivo'],
    [3, '3 cultivos']
  ])('names the card and counts %i crops', (cropCount, text) => {
    renderCard({ cropCount });

    expect(
      screen.getByRole('region', { name: 'Datos del cultivo' })
    ).toHaveTextContent(text);
  });

  it('shows the day, reports a new one and applies it', async () => {
    const props = renderCard();
    expect(dayField()).toHaveValue('2026-12-04');

    fireEvent.change(dayField(), { target: { value: '2026-12-05' } });
    await userEvent.click(applyButton());

    expect(props.sowingDay.onChange).toHaveBeenCalledWith('2026-12-05');
    expect(props.onApply).toHaveBeenCalledTimes(1);
  });

  it('cannot apply without a change', () => {
    renderCard({ canApply: false });

    expect(applyButton()).toBeDisabled();
    expect(dayField()).toBeEnabled();
  });

  it('explains that the selected crops have several days', () => {
    renderCard({ sowingDay: { value: '', isMixed: true } });

    expect(dayField()).toHaveValue('');
    expect(dayField()).toHaveAccessibleDescription('Varios valores');
  });

  it('describes a future day as planned', () => {
    renderCard({ sowingDay: { value: '2027-01-04' } });

    expect(dayField()).toHaveAccessibleDescription(
      'Siembra prevista para el 4 de enero de 2027'
    );
  });

  it('shows the error under the field and moves the focus to it', () => {
    renderCard({ sowingDay: { error: { message: 'Elige el día' } } });

    expect(screen.getByRole('alert')).toHaveTextContent('Elige el día');
    expect(dayField()).toBeInvalid();
    expect(dayField()).toHaveAccessibleDescription('Elige el día');
    expect(dayField()).toHaveFocus();
  });

  it('locks the fields while loading and shows the spinner after a delay', () => {
    vi.useFakeTimers();
    renderCard({
      status: CROP_DETAILS_STATUSES.loading,
      sowingDay: { value: '' }
    });

    expect(dayField()).toBeDisabled();
    expect(dayField()).toHaveAccessibleDescription(LOADING);
    expect(applyButton()).toBeDisabled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    act(() => vi.advanceTimersByTime(SPINNER_DELAY_MS));
    expect(screen.getByRole('status')).toHaveTextContent(LOADING);
  });

  it('locks the fields while the plan is saved', () => {
    renderCard({ isSaving: true });

    expect(dayField()).toBeDisabled();
    expect(dayField()).toHaveAccessibleDescription(
      'Espera a que se guarde el plano'
    );
    expect(applyButton()).toBeDisabled();
  });

  it('replaces the fields with the failure and offers to retry', async () => {
    const props = renderCard({
      status: CROP_DETAILS_STATUSES.error,
      error: new ApiError('Server error', 500)
    });

    expect(
      screen.getByText('No se han podido cargar los datos del cultivo.')
    ).toBeVisible();
    expect(screen.getByRole('alert')).not.toBeEmptyDOMElement();
    expect(screen.queryByLabelText('Día de siembra')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
  });

  it('links to the home page when a retry cannot help', () => {
    renderCard({
      status: CROP_DETAILS_STATUSES.error,
      error: new ApiError('Forbidden', 403)
    });

    expect(screen.getByRole('link')).toHaveAttribute('href', '/');
    expect(
      screen.queryByRole('button', { name: 'Reintentar' })
    ).not.toBeInTheDocument();
  });

  it('has no close button outside a panel that can be closed', () => {
    renderCard();

    expect(
      screen.queryByRole('button', { name: 'Cerrar ventana' })
    ).not.toBeInTheDocument();
  });

  it('closes from its own button', async () => {
    const onClose = vi.fn();
    renderCard({ onClose });

    await userEvent.click(
      screen.getByRole('button', { name: 'Cerrar ventana' })
    );

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
