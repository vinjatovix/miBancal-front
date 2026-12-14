import { describe, expect, it, vi } from 'vitest';

describe('gardenRoutes /seeds', () => {
  it('loads the texts of the plant search it shows', async () => {
    vi.resetModules();
    const { gardenRoutes } = await import('../../src/app/gardenRoutes');
    const { t } = await import('../../src/i18n/core/t');
    const route = gardenRoutes().find(({ path }) => path === '/seeds');

    await (route?.lazy as () => Promise<unknown>)();

    expect(t('plantRelations.searchAriaLabel')).toBe(
      'Buscar planta en el catálogo'
    );
  });
});
