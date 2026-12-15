import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { LegalDocumentContent } from '../../../../src/components/legal/LegalDocumentContent/LegalDocumentContent';
import type { MarkdownBlock } from '../../../../src/shared/utils/markdown/markdownTypes';

describe('LegalDocumentContent', () => {
  it('renders headings h1 to h6 with ids and paragraph text', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'heading',
        level: 1,
        id: 'heading-1',
        children: [{ type: 'text', value: 'Título 1' }]
      },
      {
        type: 'heading',
        level: 2,
        id: 'heading-2',
        children: [{ type: 'text', value: 'Título 2' }]
      },
      {
        type: 'paragraph',
        children: [{ type: 'text', value: 'Párrafo de prueba.' }]
      }
    ];

    render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    const h1 = screen.getByRole('heading', { level: 1, name: 'Título 1' });
    const h2 = screen.getByRole('heading', { level: 2, name: 'Título 2' });
    const p = screen.getByText('Párrafo de prueba.');

    expect(h1).toHaveAttribute('id', 'heading-1');
    expect(h2).toHaveAttribute('id', 'heading-2');
    expect(p.tagName).toBe('P');
  });

  it('renders unordered and ordered lists with list items', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'list',
        ordered: false,
        items: [
          [{ type: 'text', value: 'Elemento A' }],
          [{ type: 'text', value: 'Elemento B' }]
        ]
      },
      {
        type: 'list',
        ordered: true,
        items: [[{ type: 'text', value: 'Paso 1' }]]
      }
    ];

    render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('list')).toHaveLength(2);
    expect(screen.getByText('Elemento A').closest('li')).toBeInTheDocument();
    expect(screen.getByText('Paso 1').closest('li')).toBeInTheDocument();
  });

  it('renders strong and emphasis inline text and escapes raw HTML as literal text', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'paragraph',
        children: [
          { type: 'strong', children: [{ type: 'text', value: 'Negrita' }] },
          { type: 'text', value: ' y ' },
          { type: 'emphasis', children: [{ type: 'text', value: 'Cursiva' }] },
          { type: 'text', value: ' con <b>etiqueta literal</b>' }
        ]
      }
    ];

    const { container } = render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    expect(screen.getByText('Negrita').tagName).toBe('STRONG');
    expect(screen.getByText('Cursiva').tagName).toBe('EM');
    expect(container.querySelector('b')).toBeNull();
    expect(container.textContent).toContain('<b>etiqueta literal</b>');
  });

  it('renders internal link without target or rel', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: './politica-privacidad.md',
            children: [{ type: 'text', value: 'Privacidad' }]
          }
        ]
      }
    ];

    render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', { name: 'Privacidad' });

    expect(link).toHaveAttribute('href', '/privacidad');
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('rel');
  });

  it('renders external link with target blank, rel, and accessible new tab suffix', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'https://www.aepd.es',
            children: [{ type: 'text', value: 'AEPD' }]
          }
        ]
      }
    ];

    render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    const link = screen.getByRole('link', {
      name: 'AEPD (se abre en una pestaña nueva)'
    });

    expect(link).toHaveAttribute('href', 'https://www.aepd.es/');
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('renders text link as plain text without anchor element', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'paragraph',
        children: [
          {
            type: 'link',
            href: 'javascript:alert(1)',
            children: [{ type: 'text', value: 'Inseguro' }]
          }
        ]
      }
    ];

    const { container } = render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    expect(screen.queryByRole('link')).toBeNull();
    expect(container.textContent).toContain('Inseguro');
  });

  it('renders table in scrollable region with aria-labelledby matching preceding heading id', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'heading',
        level: 2,
        id: 'seccion-tabla',
        children: [{ type: 'text', value: 'Tabla de Destinatarios' }]
      },
      {
        type: 'table',
        header: [[{ type: 'text', value: 'Columna A' }]],
        rows: [[[{ type: 'text', value: 'Dato A' }]]]
      }
    ];

    render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    const region = screen.getByRole('region', {
      name: 'Tabla de Destinatarios'
    });
    const columnHeader = screen.getByRole('columnheader', {
      name: 'Columna A'
    });
    const cell = screen.getByRole('cell', { name: 'Dato A' });

    expect(region).toHaveAttribute('tabIndex', '0');
    expect(region).toHaveAttribute('aria-labelledby', 'seccion-tabla');
    expect(columnHeader).toHaveAttribute('scope', 'col');
    expect(cell).toBeInTheDocument();
  });

  it('renders table with default fallback aria-label when no preceding heading exists', () => {
    const blocks: MarkdownBlock[] = [
      {
        type: 'table',
        header: [[{ type: 'text', value: 'Columna Única' }]],
        rows: [[[{ type: 'text', value: 'Dato' }]]]
      }
    ];

    render(
      <MemoryRouter>
        <LegalDocumentContent blocks={blocks} />
      </MemoryRouter>
    );

    const region = screen.getByRole('region', {
      name: 'Tabla del documento'
    });

    expect(region).toHaveAttribute('tabIndex', '0');
    expect(region).toHaveAttribute('aria-label', 'Tabla del documento');
  });
});
