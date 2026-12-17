import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';

import { SourcesDisclosure } from '../../../../src/shared/components/SourcesDisclosure/SourcesDisclosure';

function renderDisclosure() {
  return render(
    <SourcesDisclosure summary="Fuentes (2)">
      <li>Primera cita</li>
      <li>Segunda cita</li>
    </SourcesDisclosure>
  );
}

describe('SourcesDisclosure', () => {
  it('renders a closed details element with the given summary', () => {
    const { container } = renderDisclosure();

    const details = container.querySelector('details');
    expect(details).toBeInTheDocument();
    expect(details).not.toHaveAttribute('open');
    expect(screen.getByText('Fuentes (2)').tagName).toBe('SUMMARY');
  });

  it('wraps the children in a list inside the disclosure', () => {
    const { container } = renderDisclosure();

    const list = screen.getByRole('list', { hidden: true });
    expect(container.querySelector('details')).toContainElement(list);
    expect(
      screen
        .getAllByRole('listitem', { hidden: true })
        .map((item) => item.textContent)
    ).toEqual(['Primera cita', 'Segunda cita']);
  });
});
