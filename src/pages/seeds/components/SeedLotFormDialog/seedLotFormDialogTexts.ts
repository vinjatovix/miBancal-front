import { t } from '../../../../i18n/core/t';

export function fieldLabel(field: string): string {
  switch (field) {
    case 'plantId':
      return t('seeds.form.plant');
    case 'origin':
      return t('seeds.origin.label');
    case 'variety':
      return t('seeds.form.variety');
    case 'supplier':
      return t('seeds.form.supplier');
    case 'season':
      return t('seeds.form.season');
    case 'purchasedAt':
      return t('seeds.form.purchasedAt');
    case 'harvestedAt':
      return t('seeds.form.harvestedAt');
    case 'expiresAt':
      return t('seeds.form.expiresAt');
    case 'notes':
      return t('seeds.form.notes');
    default:
      return field;
  }
}

export function resolveErrorText(error: string): string {
  switch (error) {
    case 'plant_required':
      return t('seeds.errors.plant_required');
    case 'origin_required':
      return t('seeds.errors.origin_required');
    case 'variety_too_long':
      return t('seeds.errors.variety_too_long');
    case 'supplier_too_long':
      return t('seeds.errors.supplier_too_long');
    case 'season_too_long':
      return t('seeds.errors.season_too_long');
    case 'notes_too_long':
      return t('seeds.errors.notes_too_long');
    case 'invalid_date':
      return t('seeds.errors.invalid_date');
    default:
      return error;
  }
}
