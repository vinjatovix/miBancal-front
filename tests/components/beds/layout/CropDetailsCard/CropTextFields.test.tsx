import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import CropTextFields from '../../../../../src/components/beds/layout/CropDetailsCard/CropTextFields';
import { buildFieldControl } from '../../../../test-utils/cropDetailsCardProps';
import {
  expectReadOnly,
  SAVING_LOCK
} from '../../../../test-utils/cropFieldLocks';

const FIELDS = [
  ['Variedad', 'variety'],
  ['Notas', 'notes']
] as const;
type Field = (typeof FIELDS)[number][1];

const PENDING_HINT = 'Se borrará en todos al guardar';
const MIXED_HINT = 'Varios valores';

const eraseButton = (label: string) =>
  screen.getByRole('button', { name: `Borrar en todos: ${label}` });
const cancelButton = (label: string) =>
  screen.getByRole('button', {
    name: `Cancelar el borrado en todos: ${label}`
  });

function DifferentTexts({ erasable }: { readonly erasable: Field }) {
  const [isPending, setIsPending] = useState(false);
  const field = buildFieldControl({ isMixed: !isPending });
  const eraseAll = { isPending, onToggle: () => setIsPending(!isPending) };
  return (
    <CropTextFields
      variety={buildFieldControl()}
      notes={buildFieldControl()}
      {...{ [erasable]: { ...field, eraseAll } }}
      lock={undefined}
    />
  );
}

describe('CropTextFields erasing in every crop', () => {
  it.each(FIELDS)(
    'explains and announces the erasure and its cancellation: %s',
    async (label, field) => {
      render(<DifferentTexts erasable={field} />);
      expect(screen.getAllByRole('button')).toEqual([eraseButton(label)]);
      expect(eraseButton(label)).toHaveTextContent('Borrar en todos');
      expect(screen.getByRole('status')).toBeEmptyDOMElement();

      await userEvent.click(eraseButton(label));

      const textbox = screen.getByRole('textbox', { name: label });
      expect(textbox).toHaveAccessibleDescription(PENDING_HINT);
      expect(cancelButton(label)).toHaveTextContent(/^Cancelar$/);
      expect(cancelButton(label)).toHaveFocus();
      expect(screen.getByRole('status').textContent).toBe(
        `${label}: se borrará en todos al guardar`
      );

      await userEvent.click(cancelButton(label));

      expect(textbox).toHaveAccessibleDescription(MIXED_HINT);
      expect(eraseButton(label)).toHaveFocus();
      expect(screen.getByRole('status').textContent).toBe(
        `${label}: varios valores`
      );
    }
  );

  it('has no button for the texts that are equal', () => {
    render(
      <CropTextFields
        variety={buildFieldControl({ value: 'Raf' })}
        notes={buildFieldControl()}
        lock={undefined}
      />
    );

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each(FIELDS)(
    'locks the button with the field and explains why: %s',
    async (label, field) => {
      const eraseAll = { isPending: true, onToggle: vi.fn() };
      render(
        <CropTextFields
          variety={buildFieldControl()}
          notes={buildFieldControl()}
          {...{ [field]: buildFieldControl({ eraseAll }) }}
          lock={SAVING_LOCK}
        />
      );

      expectReadOnly(cancelButton(label));
      await userEvent.click(cancelButton(label));
      expect(eraseAll.onToggle).not.toHaveBeenCalled();
      expect(
        screen.getByRole('textbox', { name: label })
      ).toHaveAccessibleDescription(SAVING_LOCK.reason);
    }
  );
});

describe('CropTextFields with an error', () => {
  it.each(FIELDS)('moves the focus to the field: %s', (label, field) => {
    const error = { message: 'Demasiado largo', takesFocus: true };
    render(
      <CropTextFields
        variety={buildFieldControl()}
        notes={buildFieldControl()}
        {...{ [field]: buildFieldControl({ error }) }}
        lock={undefined}
      />
    );

    expect(screen.getByRole('textbox', { name: label })).toHaveFocus();
  });
});
