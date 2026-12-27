import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { PlantInlineEditForm } from '../../../src/pages/plants/PlantDetail/components/PlantInlineEditForm';
import { PlantPestsSection } from '../../../src/pages/plants/PlantDetail/components/PlantPestsSection';
import { PlantThermalSection } from '../../../src/pages/plants/PlantDetail/components/PlantThermalSection';
import { PlantAnomaliesSection } from '../../../src/pages/plants/components/PlantForm/PlantAnomaliesSection';
import { PlantThermalSubsection } from '../../../src/pages/plants/components/PlantForm/PlantThermalSubsection';
import { initialPlantFormState } from '../../../src/pages/plants/components/PlantForm/utils/plantFormStateMappers';
import {
  getAnomalyCatalogSummaries,
  getAnomalySummariesBySlugs
} from '../../../src/services/anomalies.service';
import {
  buildAnomalySummary,
  buildRetiredAnomalySummary
} from '../../fixtures/anomalies/buildAnomalySummary';
import {
  buildPlant,
  buildPlantWithThermal
} from '../../fixtures/plants/buildPlant';
import { expectNoAxeViolations } from '../../test-utils/axe';
import { renderWithProviders } from '../../test-utils/renderWithProviders';

vi.mock('../../../src/services/families.service', () => ({
  getFamilyList: vi.fn(() => Promise.resolve([]))
}));

vi.mock('../../../src/services/anomalies.service', () => ({
  getAnomalyCatalogSummaries: vi.fn().mockResolvedValue([]),
  getAnomalySummariesBySlugs: vi.fn()
}));

describe('plantFormAccessibility', () => {
  it('provides accessible labels for all primary form inputs', () => {
    const plant = buildPlant();

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    expect(
      screen.getByLabelText(/nombre común principal/i)
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/nombre científico/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/url de la fotografía/i)).toBeInTheDocument();
  });

  it.each([
    { label: /altura \(cm\): mín\./i },
    { label: /altura \(cm\): máx\./i },
    { label: /envergadura \(cm\): mín\./i },
    { label: /envergadura \(cm\): máx\./i },
    { label: /marco de plantación \(cm\): mín\./i },
    { label: /marco de plantación \(cm\): máx\./i }
  ])('provides accessible label for trait input $label', ({ label }) => {
    const plant = buildPlant();

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    expect(screen.getByLabelText(label)).toBeInTheDocument();
  });

  it('marks invalid fields with aria-invalid="true" and emits role="alert"', async () => {
    const user = userEvent.setup();
    const plant = buildPlant({
      identity: {
        name: { primary: '', aliases: [] },
        scientificName: '',
        family: { id: '', name: '', slug: '' }
      },
      image: { url: '' }
    });

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const submitBtn = screen.getByRole('button', { name: 'Guardar cambios' });
    await user.click(submitBtn);

    const primaryNameInput = screen.getByLabelText(/nombre común principal/i);
    expect(primaryNameInput).toHaveAttribute('aria-invalid', 'true');

    const alerts = screen.getAllByRole('alert');
    expect(alerts.length).toBeGreaterThan(0);
  });

  it('supports keyboard focus progression across form inputs', async () => {
    const user = userEvent.setup();
    const plant = buildPlant();

    renderWithProviders(
      <PlantInlineEditForm
        plant={plant}
        etag='"1"'
        onCancel={vi.fn()}
        onSuccess={vi.fn()}
        onReload={vi.fn()}
      />
    );

    const primaryNameInput = screen.getByLabelText(/nombre común principal/i);
    await user.click(primaryNameInput);
    expect(primaryNameInput).toHaveFocus();

    await user.tab();
    const scientificNameInput = screen.getByLabelText(/nombre científico/i);
    expect(scientificNameInput).toHaveFocus();
  });

  describe('anomalies and heat needs', () => {
    const SUMMARIES = [
      buildAnomalySummary(),
      buildAnomalySummary({
        slug: 'pulgon-verde',
        name: 'Pulgón verde',
        category: 'pest'
      }),
      buildRetiredAnomalySummary({ slug: 'oidio', name: 'Oídio' })
    ];

    it('has no violations in the form subsections with errors', async () => {
      vi.mocked(getAnomalyCatalogSummaries).mockResolvedValue(SUMMARIES);
      vi.mocked(getAnomalySummariesBySlugs).mockResolvedValue(SUMMARIES);
      const values = {
        ...initialPlantFormState(),
        anomalies: ['mildiu', 'oidio'],
        thermalEnabled: true
      };
      const errors = {
        anomaly_1: 'Esta anomalía está retirada. Quítala antes de guardar.',
        thermalBase: 'Escribe la temperatura base.',
        thermalMilestone_0_gdd: 'Los grados-día deben ser mayores que 0.'
      };

      const { container } = renderWithProviders(
        <form className="plant-form">
          <PlantAnomaliesSection
            values={values}
            errors={errors}
            onChange={vi.fn()}
            originalAnomalies={['mildiu', 'oidio']}
          />
          <fieldset>
            <legend>Fenología</legend>
            <PlantThermalSubsection
              values={values}
              errors={errors}
              onChange={vi.fn()}
            />
          </fieldset>
        </form>
      );
      await screen.findByText('Retirada');

      await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
      await expect(
        expectNoAxeViolations(container, { theme: 'dark' })
      ).resolves.toBeUndefined();
    });

    it('has no violations in the detail sections', async () => {
      vi.mocked(getAnomalySummariesBySlugs).mockResolvedValue(SUMMARIES);
      const thermal = buildPlantWithThermal({
        upperCutoff: 30,
        sources: ['Cita'],
        milestones: [
          {
            milestone: 'harvest',
            targetGdd: 1200,
            fromEvent: 'transplant',
            approximate: true
          }
        ]
      }).phenology.thermal;

      const { container } = renderWithProviders(
        <>
          <PlantThermalSection thermal={thermal} />
          <PlantPestsSection anomalies={['mildiu', 'pulgon-verde']} />
        </>
      );
      await screen.findByRole('link', { name: 'Mildiu' });

      await expect(expectNoAxeViolations(container)).resolves.toBeUndefined();
    });
  });
});
