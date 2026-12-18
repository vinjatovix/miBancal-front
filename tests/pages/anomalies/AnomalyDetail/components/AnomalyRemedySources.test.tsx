import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { AnomalyRemedySources } from '../../../../../src/pages/anomalies/AnomalyDetail/components/AnomalyRemedySources';
import type { SupportResource } from '../../../../../src/types/SupportResource';

describe('AnomalyRemedySources', () => {
  it('returns null when resources array is empty', () => {
    const { container } = render(<AnomalyRemedySources resources={[]} />);

    expect(container).toBeEmptyDOMElement();
  });

  it('renders details closed by default with sources count in summary', () => {
    const resources: SupportResource[] = [
      {
        type: 'article',
        url: 'https://example.org/study.pdf',
        title: 'Estudio de eficacia'
      },
      {
        type: 'video',
        url: 'https://youtube.com/watch?v=123',
        title: 'Video demostrativo'
      }
    ];

    const { container } = render(
      <AnomalyRemedySources resources={resources} />
    );

    const details = container.querySelector('details');
    const summary = screen.getByText('Fuentes (2)');

    expect(details).toBeInTheDocument();
    expect(details).not.toHaveAttribute('open');
    expect(summary).toBeInTheDocument();
  });

  it.each([
    ['video' as const, 'path[fill="#3F7123"]'],
    ['article' as const, 'path[fill="#99AAB5"]'],
    ['image' as const, 'circle[cx="12"]']
  ])(
    'renders decorative icon for resource type %s',
    (type, expectedGlyphSelector) => {
      const resources: SupportResource[] = [
        {
          type,
          url: 'https://example.org/resource',
          title: 'Recurso'
        }
      ];

      const { container } = render(
        <AnomalyRemedySources resources={resources} />
      );

      const item = container.querySelector(`[data-resource-type="${type}"]`);
      const icon = item?.querySelector('svg.icon');

      expect(item).toBeInTheDocument();
      expect(icon).toHaveAttribute('aria-hidden', 'true');
      expect(icon?.querySelector(expectedGlyphSelector)).toBeInTheDocument();
    }
  );

  it('falls back to domain name when title is missing', () => {
    const resources: SupportResource[] = [
      {
        type: 'article',
        url: 'https://www.agronomia.example.org/docs/manual.pdf'
      }
    ];

    render(<AnomalyRemedySources resources={resources} />);

    const link = screen.getByRole('link', {
      name: /agronomia\.example\.org/i
    });

    expect(link).toHaveTextContent('agronomia.example.org');
  });

  it('renders origin source subtitle when provided', () => {
    const resources: SupportResource[] = [
      {
        type: 'article',
        url: 'https://example.org/paper.pdf',
        title: 'Estudio agronómico',
        source: 'INIA / Cátedra Agroecológica'
      }
    ];

    render(<AnomalyRemedySources resources={resources} />);

    const sourceElement = screen.getByText('INIA / Cátedra Agroecológica');

    expect(sourceElement).toBeInTheDocument();
  });

  it('renders external link with target blank and rel noopener noreferrer', () => {
    const resources: SupportResource[] = [
      {
        type: 'article',
        url: 'https://example.org/paper.pdf',
        title: 'Estudio agronómico'
      }
    ];

    render(<AnomalyRemedySources resources={resources} />);

    const link = screen.getByRole('link', { name: /Estudio agronómico/i });

    expect(link).toHaveAttribute('href', 'https://example.org/paper.pdf');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
