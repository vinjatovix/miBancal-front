import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import JournalCard from '../../../../src/pages/journal/components/JournalCard/JournalCard';
import { CardNotes } from '../../../../src/pages/journal/components/JournalCard/JournalCardParts';

describe('JournalCard', () => {
  it('takes its name from the title and can receive the focus', () => {
    render(
      <JournalCard
        id="card-1"
        icon="water_drop"
        title="Riego"
        subject="Tomate"
        place="Bancal norte"
        meta="Anotada por Lucía"
      >
        <CardNotes text="Poco agua" />
      </JournalCard>
    );
    const card = screen.getByRole('article', { name: 'Riego' });

    expect(card).toHaveAttribute('tabindex', '-1');
    for (const text of [
      'Tomate',
      'Bancal norte',
      'Poco agua',
      'Anotada por Lucía'
    ]) {
      expect(within(card).getByText(text)).toBeVisible();
    }
  });

  it('uses the given label as its name', () => {
    render(
      <JournalCard
        id="card-1"
        label="Riego del 9 de diciembre"
        icon="water_drop"
        title="Riego"
        actions={<button type="button">Borrar</button>}
      />
    );
    const card = screen.getByRole('article', {
      name: 'Riego del 9 de diciembre'
    });

    expect(within(card).getByRole('button', { name: 'Borrar' })).toBeVisible();
  });

  it('leaves out the notes when there are none', () => {
    const { container } = render(<CardNotes />);

    expect(container).toBeEmptyDOMElement();
  });
});
