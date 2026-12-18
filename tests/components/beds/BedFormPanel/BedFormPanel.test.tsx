import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedFormPanel from '../../../../src/components/beds/BedFormPanel/BedFormPanel';

describe('BedFormPanel', () => {
  it('renders dialog with title and description from help text', () => {
    render(
      <BedFormPanel
        titleKey="bed.form.profiles.bed.create_title"
        helpKey="bed.form.profiles.bed.help"
        closeLabelKey="bed.drawer.close"
        onClose={vi.fn()}
        footer={<button type="button">Submit</button>}
      >
        <input aria-label="Bed name" />
      </BedFormPanel>
    );

    const dialog = screen.getByRole('dialog', { name: 'Nuevo bancal' });

    expect(dialog).toHaveAccessibleDescription(
      'Un bancal elevado o en el suelo para cultivar directamente. Las medidas van en centímetros.'
    );
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const handleClose = vi.fn();
    render(
      <BedFormPanel
        titleKey="bed.form.profiles.bed.create_title"
        helpKey="bed.form.profiles.bed.help"
        closeLabelKey="bed.drawer.close"
        onClose={handleClose}
        footer={<button type="button">Submit</button>}
      >
        <input aria-label="Bed name" />
      </BedFormPanel>
    );
    const closeButton = screen.getByRole('button', {
      name: 'Cerrar panel de creación'
    });

    await user.click(closeButton);

    expect(handleClose).toHaveBeenCalledTimes(1);
  });

  it('focuses the first content input upon mounting instead of close button', () => {
    render(
      <BedFormPanel
        titleKey="bed.form.profiles.bed.create_title"
        helpKey="bed.form.profiles.bed.help"
        closeLabelKey="bed.drawer.close"
        onClose={vi.fn()}
        footer={<button type="button">Submit</button>}
      >
        <input aria-label="First input" />
        <input aria-label="Second input" />
      </BedFormPanel>
    );

    const firstInput = screen.getByLabelText('First input');

    expect(document.activeElement).toBe(firstInput);
  });

  it('traps focus forward from last control back to first control on Tab', async () => {
    const user = userEvent.setup();
    render(
      <BedFormPanel
        titleKey="bed.form.profiles.bed.create_title"
        closeLabelKey="bed.drawer.close"
        onClose={vi.fn()}
        footer={<button type="button">Submit</button>}
      >
        <input aria-label="First input" />
      </BedFormPanel>
    );
    const submitButton = screen.getByRole('button', { name: 'Submit' });
    const closeButton = screen.getByRole('button', {
      name: 'Cerrar panel de creación'
    });

    submitButton.focus();
    await user.tab();

    expect(document.activeElement).toBe(closeButton);
  });

  it('traps focus backward from first control back to last control on Shift+Tab', async () => {
    const user = userEvent.setup();
    render(
      <BedFormPanel
        titleKey="bed.form.profiles.bed.create_title"
        closeLabelKey="bed.drawer.close"
        onClose={vi.fn()}
        footer={<button type="button">Submit</button>}
      >
        <input aria-label="First input" />
      </BedFormPanel>
    );
    const closeButton = screen.getByRole('button', {
      name: 'Cerrar panel de creación'
    });
    const submitButton = screen.getByRole('button', { name: 'Submit' });

    closeButton.focus();
    await user.tab({ shift: true });

    expect(document.activeElement).toBe(submitButton);
  });
});
