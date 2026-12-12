import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedShapeFields, {
  type BedShapeFieldsProps
} from '../../../../src/components/beds/BedForm/BedShapeFields';
import { buildBedFormData } from '../../../fixtures/beds/buildBedFormData';

function renderFields(overrides: Partial<BedShapeFieldsProps> = {}) {
  const props: BedShapeFieldsProps = {
    idPrefix: 'bed',
    values: buildBedFormData(),
    errors: {},
    onShapeKindChange: vi.fn(),
    onFieldChange: vi.fn(),
    ...overrides
  };
  render(<BedShapeFields {...props} />);
  return { user: userEvent.setup(), props };
}

describe('BedShapeFields', () => {
  it('shows a rectangle with width, length and depth by default', () => {
    renderFields();

    expect(screen.getByLabelText('Forma')).toHaveDisplayValue('Rectangular');
    expect(screen.getByLabelText('Ancho (cm)')).toBeInTheDocument();
    expect(screen.getByLabelText('Largo (cm)')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Profundidad de sustrato (cm)')
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Diámetro (cm)')).not.toBeInTheDocument();
  });

  it('shows only the diameter and the depth for a round bed', () => {
    renderFields({
      values: buildBedFormData({ shapeKind: 'circle', diameter: '60' })
    });

    expect(screen.getByLabelText('Diámetro (cm)')).toHaveValue(60);
    expect(
      screen.getByLabelText('Profundidad de sustrato (cm)')
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Ancho (cm)')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Largo (cm)')).not.toBeInTheDocument();
  });

  it('offers no unknown option for a known shape', () => {
    renderFields();

    const options = within(screen.getByLabelText('Forma')).getAllByRole(
      'option'
    );

    expect(options.map((option) => option.textContent)).toEqual([
      'Rectangular',
      'Redonda'
    ]);
  });

  it('selects a disabled unknown option for an unknown stored shape', () => {
    renderFields({ values: buildBedFormData({ shapeKind: 'unknown' }) });

    const select = screen.getByLabelText('Forma');
    const unknown = within(select).getByRole('option', { name: 'Otra forma' });

    expect(select).toHaveDisplayValue('Otra forma');
    expect(unknown).toBeDisabled();
  });

  it('reports a known shape chosen over an unknown stored shape', async () => {
    const { user, props } = renderFields({
      values: buildBedFormData({ shapeKind: 'unknown' })
    });

    await user.selectOptions(screen.getByLabelText('Forma'), 'Redonda');

    expect(props.onShapeKindChange).toHaveBeenCalledWith('circle');
  });

  it('reports field edits with the field name', async () => {
    const { user, props } = renderFields({
      values: buildBedFormData({ shapeKind: 'circle', diameter: '' })
    });

    await user.type(screen.getByLabelText('Diámetro (cm)'), '7');

    expect(props.onFieldChange).toHaveBeenCalledWith('diameter', '7');
  });

  it('shows the diameter error next to its field', () => {
    renderFields({
      values: buildBedFormData({ shapeKind: 'circle', diameter: '0' }),
      errors: { diameter: 'bed.form.errors.dimension_min' }
    });

    expect(
      screen.getByText('La medida debe ser mayor que 0 cm.')
    ).toBeInTheDocument();
  });
});
