import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AnomalyRemedies } from '../../../../../src/pages/anomalies/AnomalyDetail/components/AnomalyRemedies';
import type { AnomalyRemedyView } from '../../../../../src/types/Anomaly/Anomaly';
import {
  buildAnomalyRemedyView,
  buildRemedySummary
} from '../../../../fixtures/anomalies/buildAnomaly';

describe('AnomalyRemedies', () => {
  it.each([
    ['undefined', undefined],
    ['empty', []]
  ])('returns null when remedies is %s', (_, remedies) => {
    const { container } = render(<AnomalyRemedies remedies={remedies} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders section title with catalog remedies heading', () => {
    const remedies: AnomalyRemedyView[] = [buildAnomalyRemedyView()];

    render(
      <MemoryRouter>
        <AnomalyRemedies remedies={remedies} />
      </MemoryRouter>
    );

    const heading = screen.getByRole('heading', {
      level: 2,
      name: 'Remedios del catálogo'
    });

    expect(heading).toBeInTheDocument();
  });

  it('preserves strict array order as received', () => {
    const remedyFirst = buildAnomalyRemedyView({
      input: buildRemedySummary({
        name: 'Leche desnatada',
        slug: 'leche-desnatada'
      })
    });
    const remedySecond = buildAnomalyRemedyView({
      input: buildRemedySummary({
        id: 'potassium-bicarbonate',
        name: 'Bicarbonato potásico',
        slug: 'bicarbonato-potasico'
      })
    });

    render(
      <MemoryRouter>
        <AnomalyRemedies remedies={[remedyFirst, remedySecond]} />
      </MemoryRouter>
    );

    const links = screen.getAllByRole('link');

    expect(links[0]).toHaveTextContent('Leche desnatada');
    expect(links[1]).toHaveTextContent('Bicarbonato potásico');
  });

  it('renders interactive link to garden input when input is a RemedySummary', () => {
    const remedy = buildAnomalyRemedyView({
      input: buildRemedySummary({
        name: 'Jabón potásico',
        slug: 'jabon-potasico'
      })
    });

    render(
      <MemoryRouter>
        <AnomalyRemedies remedies={[remedy]} />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Jabón potásico' });

    expect(link).toHaveAttribute('href', '/garden-inputs/jabon-potasico');
  });

  it('renders unlinked plain text when input is a raw string slug for retired input', () => {
    const remedy = buildAnomalyRemedyView({
      input: 'insumo-antiguo-retirado'
    });

    render(
      <MemoryRouter>
        <AnomalyRemedies remedies={[remedy]} />
      </MemoryRouter>
    );

    const textElement = screen.getByText('insumo-antiguo-retirado');
    const links = screen.queryByRole('link');

    expect(textElement).toBeInTheDocument();
    expect(textElement.tagName).toBe('SPAN');
    expect(links).not.toBeInTheDocument();
  });

  it.each([
    ['preventive' as const, 'Preventivo'],
    ['curative' as const, 'Curativo']
  ])('renders purpose badge for %s as %s', (purpose, expectedLabel) => {
    const remedy = buildAnomalyRemedyView({
      purposes: [purpose]
    });

    render(
      <MemoryRouter>
        <AnomalyRemedies remedies={[remedy]} />
      </MemoryRouter>
    );

    const badge = screen.getByText(expectedLabel);

    expect(badge).toBeInTheDocument();
  });

  it('renders both purpose badges when remedy has both preventive and curative purposes', () => {
    const remedy = buildAnomalyRemedyView({
      purposes: ['preventive', 'curative']
    });

    const { container } = render(
      <MemoryRouter>
        <AnomalyRemedies remedies={[remedy]} />
      </MemoryRouter>
    );

    const badges = container.querySelectorAll('.anomaly-remedy__badge');

    expect(badges).toHaveLength(2);
  });

  it.each([undefined, []])(
    'omits purpose badges when purposes is %s without placeholder',
    (purposes) => {
      const remedy = buildAnomalyRemedyView({
        purposes
      });

      const { container } = render(
        <MemoryRouter>
          <AnomalyRemedies remedies={[remedy]} />
        </MemoryRouter>
      );

      const badges = container.querySelectorAll('.anomaly-remedy__badge');

      expect(badges).toHaveLength(0);
    }
  );

  it('renders sources disclosure when resources are present', () => {
    const remedy = buildAnomalyRemedyView({
      resources: [
        {
          type: 'article',
          url: 'https://example.org/remedio-info.pdf',
          title: 'Ficha de aplicación'
        }
      ]
    });

    render(
      <MemoryRouter>
        <AnomalyRemedies remedies={[remedy]} />
      </MemoryRouter>
    );

    const sourcesSummary = screen.getByText('Fuentes (1)');

    expect(sourcesSummary).toBeInTheDocument();
  });

  it.each([undefined, []])(
    'omits sources disclosure when resources is %s',
    (resources) => {
      const remedy = buildAnomalyRemedyView({
        resources
      });

      render(
        <MemoryRouter>
          <AnomalyRemedies remedies={[remedy]} />
        </MemoryRouter>
      );

      const sourcesSummary = screen.queryByText(/Fuentes/i);

      expect(sourcesSummary).not.toBeInTheDocument();
    }
  );

  it('encodes the slug in the link to the garden input', () => {
    const remedy = buildAnomalyRemedyView({
      input: buildRemedySummary({ slug: 'jabón potásico' })
    });

    render(
      <MemoryRouter>
        <AnomalyRemedies remedies={[remedy]} />
      </MemoryRouter>
    );

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/garden-inputs/jab%C3%B3n%20pot%C3%A1sico'
    );
  });
});
