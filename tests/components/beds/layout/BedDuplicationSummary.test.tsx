import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedDuplicationSummary from '../../../../src/components/beds/layout/BedDuplicationDialog/BedDuplicationSummary';
import type {
  DuplicatedBed,
  DuplicationResult
} from '../../../../src/shared/utils/bedDuplication/bedDuplicationTypes';

function copy(overrides: Partial<DuplicatedBed> = {}): DuplicatedBed {
  return {
    id: 'id',
    name: 'Maceta 2',
    placed: true,
    outsideFrame: false,
    outsideView: false,
    cropsCopied: null,
    ...overrides
  };
}

function result(overrides: Partial<DuplicationResult> = {}): DuplicationResult {
  return {
    requested: 10,
    created: [copy()],
    failedAt: null,
    layoutError: null,
    cropsRequested: false,
    ...overrides
  };
}

describe('BedDuplicationSummary', () => {
  it('shows how many copies were created out of the requested ones', () => {
    render(
      <BedDuplicationSummary
        result={result({
          created: Array.from({ length: 6 }, (_, index) =>
            copy({ id: String(index) })
          ),
          failedAt: 6
        })}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('status')).toHaveTextContent(
      'Se han creado 6 de 10 copias.'
    );
  });

  it('names the copies left unplaced and how to place them', () => {
    render(
      <BedDuplicationSummary
        result={result({
          created: [copy({ name: 'Maceta 2', placed: false })],
          layoutError: 'other'
        })}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.getByText(/Sin colocar en el plano .*: Maceta 2\./)
    ).toBeInTheDocument();
    expect(
      screen.getByText('No se han podido colocar las copias en el plano.')
    ).toBeInTheDocument();
  });

  it('names the copies without crops only when crops were requested', () => {
    const created = [copy({ name: 'Maceta 3', cropsCopied: false })];
    const { rerender } = render(
      <BedDuplicationSummary
        result={result({ created, cropsRequested: true })}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.getByText('Sin los cultivos copiados: Maceta 3.')
    ).toBeInTheDocument();

    rerender(
      <BedDuplicationSummary
        result={result({ created, cropsRequested: false })}
        onClose={vi.fn()}
      />
    );
    expect(screen.queryByText(/Sin los cultivos copiados/)).toBeNull();
  });

  it('explains a concurrency conflict', () => {
    render(
      <BedDuplicationSummary
        result={result({ layoutError: 'concurrency' })}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.getByText(/El plano cambió mientras se duplicaba/)
    ).toBeInTheDocument();
  });

  it('lists the copies that ended up outside the frame', () => {
    render(
      <BedDuplicationSummary
        result={result({ created: [copy({ outsideFrame: true })] })}
        onClose={vi.fn()}
      />
    );

    expect(
      screen.getByText('Fuera del marco del plano: Maceta 2.')
    ).toBeInTheDocument();
  });

  it('calls onClose from the close button', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(<BedDuplicationSummary result={result()} onClose={onClose} />);

    await user.click(screen.getByRole('button', { name: 'Cerrar' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
