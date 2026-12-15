import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import CropGrowthStatusControl, {
  type CropGrowthStatusControlProps
} from '../../../../src/components/beds/layout/CropGrowthStatusControl';
import type { CropGrowthStatusView } from '../../../../src/types/PlantInstance/plantPlacementTypes';

interface RenderOverrides {
  readonly status?: CropGrowthStatusView;
  readonly crops?: CropGrowthStatusControlProps['crops'];
  readonly disabled?: boolean;
}

function renderControl({
  status = 'planted',
  crops = [{ name: 'Tomate', status }],
  disabled = false
}: RenderOverrides = {}) {
  const props: CropGrowthStatusControlProps = {
    crops,
    onChange: vi.fn(),
    disabled
  };
  const view = render(<CropGrowthStatusControl {...props} />);
  return { ...view, props };
}

function statusSelect(): HTMLSelectElement {
  return screen.getByRole<HTMLSelectElement>('combobox', {
    name: 'Estado de Tomate'
  });
}

describe('CropGrowthStatusControl with final statuses', () => {
  it('offers the five contract statuses in order for a living crop', () => {
    renderControl();

    const options = within(statusSelect()).getAllByRole('option');
    expect(options.map((option) => option.textContent)).toEqual([
      'Sembrado',
      'Plantado',
      'Creciendo',
      'Cosechado (cultivo terminado)',
      'Muerto'
    ]);
    expect(statusSelect().value).toBe('planted');
    expect(screen.queryByText(/Estado final/)).not.toBeInTheDocument();
  });

  it.each([
    ['harvested', 'Cosechado (cultivo terminado)'],
    ['dead', 'Muerto']
  ] as const)(
    'asks for confirmation before marking a living crop as %s',
    async (status, label) => {
      const user = userEvent.setup();
      const { props } = renderControl();

      await user.selectOptions(statusSelect(), status);

      const dialog = screen.getByRole('alertdialog', {
        name: `¿Marcar Tomate como ${label}?`
      });
      expect(
        within(dialog).getByText('Un cultivo cosechado o muerto:')
      ).toBeInTheDocument();
      const consequences = within(dialog).getAllByRole('listitem');
      expect(consequences).toHaveLength(4);
      expect(
        within(dialog).getByText(
          'Si te equivocas, puedes volver a cambiar el estado'
        )
      ).toBeInTheDocument();
      expect(props.onChange).not.toHaveBeenCalled();
    }
  );

  it('shows the final harvest note only when confirming a harvest', async () => {
    const user = userEvent.setup();
    renderControl();

    await user.selectOptions(statusSelect(), 'harvested');
    expect(
      screen.getByText(/No sirve para cosechas parciales ni repetidas/)
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    await user.selectOptions(statusSelect(), 'dead');
    expect(
      screen.queryByText(/No sirve para cosechas parciales ni repetidas/)
    ).not.toBeInTheDocument();
  });

  it('keeps the effective status and returns focus when cancelling', async () => {
    const user = userEvent.setup();
    const { props } = renderControl();

    await user.selectOptions(statusSelect(), 'dead');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(props.onChange).not.toHaveBeenCalled();
    expect(statusSelect().value).toBe('planted');
    expect(statusSelect()).toHaveFocus();
  });

  it('keeps the effective status when closing with Escape', async () => {
    const user = userEvent.setup();
    const { props } = renderControl();

    await user.selectOptions(statusSelect(), 'harvested');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(props.onChange).not.toHaveBeenCalled();
    expect(statusSelect().value).toBe('planted');
    expect(statusSelect()).toHaveFocus();
  });

  it('applies the final status and returns focus when confirming', async () => {
    const user = userEvent.setup();
    const { props } = renderControl();

    await user.selectOptions(statusSelect(), 'dead');
    await user.click(
      screen.getByRole('button', { name: 'Marcar como Muerto' })
    );

    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('dead');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    expect(statusSelect()).toHaveFocus();
  });

  it.each(['harvested', 'dead'] as const)(
    'keeps the selector and shows the final note for a %s crop',
    (status) => {
      renderControl({ status });

      expect(statusSelect().value).toBe(status);
      expect(
        screen.getByText(
          'Estado final: ya no cuenta como vivo. Si es un error, elige otro estado'
        )
      ).toBeInTheDocument();
    }
  );

  it('shows an unknown status as text without a selector', () => {
    renderControl({ status: 'unknown' });

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByText('No disponible')).toBeInTheDocument();
    expect(
      screen.getByText('Este estado no se puede cambiar desde la app')
    ).toBeInTheDocument();
  });

  it('disables the selector', () => {
    renderControl({ disabled: true });

    expect(statusSelect()).toBeDisabled();
  });
});

describe('CropGrowthStatusControl without confirmation', () => {
  it('applies another living status at once', async () => {
    const user = userEvent.setup();
    const { props } = renderControl();

    await user.selectOptions(statusSelect(), 'growing');

    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('growing');
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
  });

  it.each(['growing', 'harvested'] as const)(
    'reopens or changes a dead crop to %s at once',
    async (status) => {
      const user = userEvent.setup();
      const { props } = renderControl({ status: 'dead' });

      await user.selectOptions(statusSelect(), status);

      expect(props.onChange).toHaveBeenCalledExactlyOnceWith(status);
      expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
    }
  );

  it('ignores choosing the current status', async () => {
    const user = userEvent.setup();
    const { props } = renderControl();

    await user.selectOptions(statusSelect(), 'planted');

    expect(props.onChange).not.toHaveBeenCalled();
  });
});

describe('CropGrowthStatusControl with several crops', () => {
  function severalSelect(count: number): HTMLSelectElement {
    return screen.getByRole<HTMLSelectElement>('combobox', {
      name: `Estado de ${count} cultivos`
    });
  }

  it('shows the shared status of several crops', () => {
    renderControl({
      crops: [
        { name: 'Tomate', status: 'dead' },
        { name: 'Lechuga', status: 'dead' }
      ]
    });

    expect(severalSelect(2).value).toBe('dead');
    expect(screen.getByText(/^Estado final/)).toBeInTheDocument();
  });

  it('shows mixed statuses and applies a living status to all at once', async () => {
    const user = userEvent.setup();
    const { props } = renderControl({
      crops: [
        { name: 'Tomate', status: 'planted' },
        { name: 'Lechuga', status: 'growing' }
      ]
    });
    expect(
      within(severalSelect(2)).getByRole<HTMLOptionElement>('option', {
        name: 'Varios estados'
      }).selected
    ).toBe(true);

    await user.selectOptions(severalSelect(2), 'growing');

    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('growing');
  });

  it('asks for confirmation naming how many crops become final', async () => {
    const user = userEvent.setup();
    const { props } = renderControl({
      crops: [
        { name: 'Tomate', status: 'planted' },
        { name: 'Lechuga', status: 'harvested' },
        { name: 'Albahaca', status: 'growing' }
      ]
    });

    await user.selectOptions(severalSelect(3), 'dead');
    await user.click(
      within(
        screen.getByRole('alertdialog', {
          name: '¿Cambiar el estado de 3 cultivos a «Muerto»?'
        })
      ).getByRole('button', { name: 'Marcar como Muerto' })
    );

    expect(props.onChange).toHaveBeenCalledExactlyOnceWith('dead');
  });

  it.each([
    [
      'counts only the crops that change',
      [
        { name: 'Tomate', status: 'unknown' },
        { name: 'Lechuga', status: 'growing' },
        { name: 'Albahaca', status: 'planted' },
        { name: 'Puerro', status: 'harvested' }
      ],
      4,
      '¿Cambiar el estado de 2 cultivos a «Cosechado (cultivo terminado)»?'
    ],
    [
      'names the only crop that changes',
      [
        { name: 'Tomate', status: 'harvested' },
        { name: 'Lechuga', status: 'growing' }
      ],
      2,
      '¿Marcar Lechuga como Cosechado (cultivo terminado)?'
    ]
  ] as const)(
    '%s in the confirmation title',
    async (_label, crops, selectedCount, title) => {
      const user = userEvent.setup();
      renderControl({ crops });

      await user.selectOptions(severalSelect(selectedCount), 'harvested');

      expect(
        screen.getByRole('alertdialog', { name: title })
      ).toBeInTheDocument();
    }
  );

  it('warns that crops with an unknown status will not change', () => {
    renderControl({
      crops: [
        { name: 'Tomate', status: 'unknown' },
        { name: 'Lechuga', status: 'growing' }
      ]
    });

    expect(severalSelect(2).value).toBe('growing');
    expect(
      screen.getByText('Los cultivos con estado no disponible no cambiarán')
    ).toBeInTheDocument();
  });

  it('shows no selector when every selected crop has an unknown status', () => {
    renderControl({
      crops: [
        { name: 'Tomate', status: 'unknown' },
        { name: 'Lechuga', status: 'unknown' }
      ]
    });

    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.getByText('No disponible')).toBeInTheDocument();
  });
});
