import { render, screen } from '@testing-library/react';
import { useRef } from 'react';
import { describe, expect, it } from 'vitest';

import {
  PLANTING_PANEL_VIEWS,
  type PlantingPanelView
} from '../../../../../src/pages/locations/LocationLayoutPage/hooks/plantingPanelView';
import { usePanelViewFocus } from '../../../../../src/pages/locations/LocationLayoutPage/hooks/usePanelViewFocus';

const TARGETS = { search: 'Buscar planta', unplacedTab: 'Sin sitio' } as const;
const TITLE = 'Colocar Albahaca';
const FIELD = 'Notas';
const PLAN = 'Plano';

const { tabs, placing, details } = PLANTING_PANEL_VIEWS;

interface ColumnProps {
  readonly view: PlantingPanelView;
  readonly isUnplacedOpen?: boolean;
  readonly hasField?: boolean;
}

function Column({
  view,
  isUnplacedOpen = false,
  hasField = true
}: ColumnProps) {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const unplacedTabRef = useRef<HTMLButtonElement>(null);
  const columnFocus = usePanelViewFocus(view, {
    placing: titleRef,
    tabs: isUnplacedOpen ? unplacedTabRef : searchRef
  });
  return (
    <>
      <button type="button">{PLAN}</button>
      <div {...columnFocus}>
        {view === placing && (
          <h3 ref={titleRef} tabIndex={-1}>
            {TITLE}
          </h3>
        )}
        {view === details && hasField && <input aria-label={FIELD} />}
        <div hidden={view !== tabs}>
          <button ref={unplacedTabRef} type="button">
            {TARGETS.unplacedTab}
          </button>
          <input ref={searchRef} aria-label={TARGETS.search} />
        </div>
      </div>
    </>
  );
}

function renderColumn(initial: ColumnProps) {
  const { rerender } = render(<Column {...initial} />);
  return (props: ColumnProps) => rerender(<Column {...props} />);
}

function focusOn(name: string): void {
  const target = screen.queryByLabelText(name) ?? screen.getByText(name);
  target.focus();
  expect(target).toHaveFocus();
}

describe('usePanelViewFocus', () => {
  it('moves the focus from the catalog to the title of the plant', () => {
    const show = renderColumn({ view: tabs });
    focusOn(TARGETS.search);

    show({ view: placing });

    expect(screen.getByRole('heading', { name: TITLE })).toHaveFocus();
  });

  it.each([
    { from: placing, name: TITLE },
    { from: details, name: FIELD }
  ])('moves the focus from $from to the catalog search', ({ from, name }) => {
    const show = renderColumn({ view: from });
    focusOn(name);

    show({ view: tabs });

    expect(screen.getByLabelText(TARGETS.search)).toHaveFocus();
  });

  it('moves the focus to the tab of the unplaced crops when it is open', () => {
    const show = renderColumn({ view: details, isUnplacedOpen: true });
    focusOn(FIELD);

    show({ view: tabs, isUnplacedOpen: true });

    expect(
      screen.getByRole('button', { name: TARGETS.unplacedTab })
    ).toHaveFocus();
  });

  it('leaves the focus on the plan in every change', () => {
    const show = renderColumn({ view: tabs });
    focusOn(PLAN);

    for (const view of [placing, tabs, details, tabs]) {
      show({ view });
      expect(screen.getByRole('button', { name: PLAN })).toHaveFocus();
    }
  });

  it('leaves the focus on the plan after being in the column', () => {
    const show = renderColumn({ view: tabs });
    focusOn(TARGETS.search);
    focusOn(PLAN);

    show({ view: placing });

    expect(screen.getByRole('button', { name: PLAN })).toHaveFocus();
  });

  it('does not take the focus lost with a control removed from the details', () => {
    const show = renderColumn({ view: details });
    focusOn(FIELD);
    show({ view: details, hasField: false });
    expect(document.body).toHaveFocus();

    show({ view: tabs });

    expect(document.body).toHaveFocus();
  });

  it('forgets the focus it had after showing the details', () => {
    const show = renderColumn({ view: tabs });
    focusOn(TARGETS.search);
    show({ view: details });
    focusOn(PLAN);

    show({ view: tabs });

    expect(screen.getByRole('button', { name: PLAN })).toHaveFocus();
  });

  it('does not take the focus when the details closed with it lost', () => {
    const show = renderColumn({ view: placing });
    focusOn(TITLE);
    show({ view: details });

    show({ view: tabs });

    expect(document.body).toHaveFocus();
  });
});
