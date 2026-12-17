import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import BedShapeFields, {
  type BedShapeFieldsProps
} from '../../../../src/components/beds/BedForm/BedShapeFields';
import { GROWING_SPACE_PROFILES } from '../../../../src/components/beds/BedForm/growingSpaceProfiles';
import { buildBedFormData } from '../../../fixtures/beds/buildBedFormData';

function renderFields(overrides: Partial<BedShapeFieldsProps> = {}) {
  const props: BedShapeFieldsProps = {
    idPrefix: 'bed',
    profile: GROWING_SPACE_PROFILES.bed,
    values: buildBedFormData(),
    errors: {},
    onShapeKindChange: vi.fn(),
    onFieldChange: vi.fn(),
    ...overrides
  };
  render(<BedShapeFields {...props} />);
  return { user: userEvent.setup(), props };
}

function shapeOptionLabels(): readonly string[] {
  return within(screen.getByLabelText('Forma'))
    .getAllByRole('option')
    .map((option) => option.textContent ?? '');
}

describe('BedShapeFields', () => {
  it('shows a bed rectangle with width, length and plain depth examples', () => {
    renderFields();

    expect(screen.getByLabelText('Forma')).toHaveDisplayValue('Rectangular');
    expect(screen.getByLabelText('Ancho (cm)')).toHaveAttribute(
      'placeholder',
      '120'
    );
    expect(screen.getByLabelText('Largo (cm)')).toHaveAttribute(
      'placeholder',
      '300'
    );
    expect(screen.getByLabelText('Profundidad (cm)')).toHaveAttribute(
      'placeholder',
      '30'
    );
    expect(screen.queryByLabelText('Diámetro (cm)')).not.toBeInTheDocument();
  });

  it('shows a round container with diameter and substrate depth examples', () => {
    renderFields({
      profile: GROWING_SPACE_PROFILES.container,
      values: buildBedFormData({ shapeKind: 'circle', diameter: '' })
    });

    expect(screen.getByLabelText('Diámetro (cm)')).toHaveAttribute(
      'placeholder',
      '40'
    );
    expect(
      screen.getByLabelText('Profundidad de sustrato (cm)')
    ).toHaveAttribute('placeholder', '35');
    expect(screen.queryByLabelText('Ancho (cm)')).not.toBeInTheDocument();
    expect(screen.queryByLabelText('Largo (cm)')).not.toBeInTheDocument();
  });

  it('orders the container shapes round first and names the planter', () => {
    renderFields({
      profile: GROWING_SPACE_PROFILES.container,
      values: buildBedFormData({ shapeKind: 'circle' })
    });

    expect(shapeOptionLabels()).toEqual(['Redonda', 'Rectangular (jardinera)']);
  });

  it('offers no unknown option for a known shape', () => {
    renderFields();

    expect(shapeOptionLabels()).toEqual(['Rectangular', 'Redonda']);
  });

  it('uses the rectangle measures and a disabled option for an unknown stored shape', () => {
    renderFields({ values: buildBedFormData({ shapeKind: 'unknown' }) });

    const select = screen.getByLabelText('Forma');
    const unknown = within(select).getByRole('option', { name: 'Otra forma' });

    expect(select).toHaveDisplayValue('Otra forma');
    expect(unknown).toBeDisabled();
    expect(screen.getByLabelText('Ancho (cm)')).toHaveAttribute(
      'placeholder',
      '120'
    );
    expect(screen.getByLabelText('Profundidad (cm)')).toBeInTheDocument();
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
