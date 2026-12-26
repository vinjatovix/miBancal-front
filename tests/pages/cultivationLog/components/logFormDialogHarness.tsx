import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import '../../../../src/i18n/messages/cultivationLog';
import '../../../../src/i18n/messages/plantRelations';
import LogFormDialog from '../../../../src/pages/cultivationLog/components/LogFormDialog/LogFormDialog';
import type { LogGarden } from '../../../../src/pages/cultivationLog/hooks/useLogGarden';
import { getAnomalyCatalogSummaries } from '../../../../src/services/anomalies.service';
import { recordCultivationLogEntry } from '../../../../src/services/cultivationLog.service';
import { getGardenInputCatalog } from '../../../../src/services/gardenInputs.service';
import { searchPlants } from '../../../../src/services/plants.service';
import {
  clearStoredToken,
  setStoredToken
} from '../../../../src/shared/auth/session';
import { buildAnomalySummary } from '../../../fixtures/anomalies/buildAnomalySummary';
import { createTestJwt } from '../../../fixtures/auth/authFixtures';
import { buildWateringEntry } from '../../../fixtures/cultivationLog/buildCultivationLogEntry';
import { buildLogGardenState } from '../../../fixtures/cultivationLog/buildLogGarden';
import { NETTLE } from '../../../fixtures/cultivationLog/buildLogNames';
import { renderWithProviders } from '../../../test-utils/renderWithProviders';

export const FORM_TODAY = '2026-12-09';

export const formMocks = {
  record: vi.mocked(recordCultivationLogEntry),
  getGardenInputCatalog: vi.mocked(getGardenInputCatalog),
  getAnomalyCatalogSummaries: vi.mocked(getAnomalyCatalogSummaries),
  searchPlants: vi.mocked(searchPlants)
};

export const FORM_ANOMALIES = [
  buildAnomalySummary({ slug: 'pulgon', name: 'Pulgón', category: 'pest' }),
  buildAnomalySummary({ slug: 'mildiu', name: 'Mildiu', category: 'disease' }),
  buildAnomalySummary({
    slug: 'golpe-de-sol',
    name: 'Golpe de sol',
    category: 'disorder'
  })
];

export function setUpLogForm(): void {
  vi.clearAllMocks();
  clearStoredToken();
  sessionStorage.clear();
  setStoredToken(createTestJwt());
  formMocks.record.mockResolvedValue(buildWateringEntry());
  formMocks.getGardenInputCatalog.mockResolvedValue([NETTLE]);
  formMocks.getAnomalyCatalogSummaries.mockResolvedValue(FORM_ANOMALIES);
  formMocks.searchPlants.mockResolvedValue({
    data: [],
    pagination: { page: 1, limit: 5, totalPages: 0, totalItems: 0 }
  });
}

export function renderLogForm(garden: LogGarden = buildLogGardenState()) {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  renderWithProviders(
    <LogFormDialog
      garden={garden}
      today={FORM_TODAY}
      onClose={onClose}
      onSaved={onSaved}
    />
  );
  const user = userEvent.setup();
  const dialog = screen.getByRole('dialog', { name: 'Anotar labor' });
  const field = (name: string | RegExp) =>
    within(dialog).getByRole('combobox', { name });
  return {
    user,
    dialog,
    onSaved,
    onClose,
    field,
    choose: (name: string | RegExp, option: string) =>
      user.selectOptions(field(name), option),
    save: () =>
      user.click(within(dialog).getByRole('button', { name: 'Guardar' }))
  };
}

export function optionsOf(select: HTMLElement): (string | null)[] {
  return Array.from(
    select.querySelectorAll('option'),
    (option) => option.textContent
  );
}
