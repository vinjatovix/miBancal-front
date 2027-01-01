import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import CropSeedLotField, {
  type CropSeedLotControl
} from '../../../../../src/components/beds/layout/CropDetailsCard/CropSeedLotField';
import {
  buildSeedLot,
  seedLotId
} from '../../../../fixtures/seedLots/buildSeedLot';
import { buildSeedLotControl } from '../../../../test-utils/cropDetailsCardProps';
import type { CropFieldLock } from '../../../../../src/components/beds/layout/CropDetailsCard/cropFieldLock';
import {
  expectReadOnly,
  SAVING_LOCK
} from '../../../../test-utils/cropFieldLocks';

const EXPIRED = buildSeedLot({
  id: seedLotId(1),
  variety: 'Raf',
  expiresAt: '2025-12-31'
});
const CURRENT = buildSeedLot({
  id: seedLotId(2),
  variety: 'Rosa de Barbastro',
  expiresAt: '2027-12-31'
});
const DELETED_LOT_ID = seedLotId(9);
const UNAVAILABLE = 'Lote no disponible';

function renderField(
  overrides: Partial<CropSeedLotControl> = {},
  lock?: CropFieldLock
) {
  const seedLot = buildSeedLotControl({
    lots: [EXPIRED, CURRENT],
    ...overrides
  });
  render(<CropSeedLotField seedLot={seedLot} today="2026-12-25" lock={lock} />);
  return seedLot;
}

const field = () => screen.getByRole('combobox', { name: 'Lote de semillas' });
const options = () => within(field()).getAllByRole('option');

describe('CropSeedLotField', () => {
  it('lists no lot first, then the current lots and the expired ones', () => {
    renderField();

    expect(options().map((option) => option.textContent)).toEqual([
      'Sin lote',
      expect.stringMatching(/^Rosa de Barbastro · [^(]*$/),
      expect.stringMatching(/^Raf · .*\(Caducado\)$/)
    ]);
    expect(field()).toHaveDisplayValue('Sin lote');
  });

  it('shows the lot of the crops and reports another one or none', async () => {
    const seedLot = renderField({ value: CURRENT.id });
    expect(field()).toHaveValue(CURRENT.id);
    expect(field()).toHaveDisplayValue(/^Rosa de Barbastro · /);
    expect(screen.queryByText(UNAVAILABLE)).not.toBeInTheDocument();

    await userEvent.selectOptions(field(), EXPIRED.id);
    await userEvent.selectOptions(field(), 'Sin lote');

    expect(seedLot.onChange).toHaveBeenNthCalledWith(1, EXPIRED.id);
    expect(seedLot.onChange).toHaveBeenNthCalledWith(2, '');
  });

  it.each([
    [CURRENT.id, 'Caduca el 31 de diciembre de 2027'],
    [EXPIRED.id, 'Caducó el 31 de diciembre de 2025']
  ])('shows the expiry of the chosen lot %s below', (value, text) => {
    renderField({ value });

    expect(field()).toHaveAccessibleDescription(text);
  });

  it('shows no expiry with several lots', () => {
    renderField({ value: CURRENT.id, isMixed: true });

    expect(field()).not.toHaveAccessibleDescription();
  });

  it('waits blocked while the lots load, without saying that there is no lot', () => {
    renderField({ lots: undefined });

    expect(field()).toBeDisabled();
    expect(field()).toHaveDisplayValue('');
    expect(field()).toHaveAccessibleDescription('Cargando lotes…');
    expect(screen.queryByText('Sin lote')).not.toBeInTheDocument();
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('explains the failure and retries', async () => {
    const seedLot = renderField({ lots: undefined, hasLotsError: true });

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Error al cargar lotes'
    );
    expect(field()).toBeDisabled();
    expect(field()).toHaveAccessibleDescription('Error al cargar lotes');

    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(seedLot.onRetryLots).toHaveBeenCalledTimes(1);
  });

  it('keeps the known lots when a later reading fails', () => {
    renderField({ value: CURRENT.id, hasLotsError: true });

    expect(field()).toBeEnabled();
    expect(field()).toHaveValue(CURRENT.id);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('says that the plant has no lots', () => {
    renderField({ lots: [] });

    expect(field()).toHaveDisplayValue('Sin lote');
    expect(field()).toHaveAccessibleDescription('Sin lotes');
  });

  it.each([
    ['with other lots', [CURRENT]],
    ['without other lots', []]
  ])('lets a deleted lot be removed %s', async (_, lots) => {
    const seedLot = renderField({ value: DELETED_LOT_ID, lots });

    expect(field()).toHaveDisplayValue(UNAVAILABLE);
    expect(screen.getByRole('option', { name: UNAVAILABLE })).toBeDisabled();

    await userEvent.selectOptions(field(), 'Sin lote');
    expect(seedLot.onChange).toHaveBeenCalledExactlyOnceWith('');
  });

  it('shows several lots as a value that cannot be chosen', async () => {
    const seedLot = renderField({ isMixed: true });

    expect(field()).toHaveDisplayValue('Varios valores');
    expect(
      screen.getByRole('option', { name: 'Varios valores' })
    ).toBeDisabled();

    await userEvent.selectOptions(field(), 'Sin lote');
    expect(seedLot.onChange).toHaveBeenCalledExactlyOnceWith('');
  });

  it('explains a block before the state of the lots', () => {
    renderField({ blockReason: 'Motivo', lots: undefined, hasLotsError: true });

    expect(field()).toBeDisabled();
    expect(field()).toHaveAccessibleDescription('Motivo');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('ignores another lot while the plan is saved', async () => {
    const seedLot = renderField({ value: CURRENT.id }, SAVING_LOCK);

    await userEvent.selectOptions(field(), 'Sin lote');

    expectReadOnly(field());
    expect(field()).toHaveValue(CURRENT.id);
    expect(seedLot.onChange).not.toHaveBeenCalled();
  });

  it('explains a lock of the whole card before its own block', () => {
    renderField({ blockReason: 'Motivo' }, SAVING_LOCK);

    expect(field()).toHaveAccessibleDescription(SAVING_LOCK.reason);
    expect(field()).toBeDisabled();
  });
});
