import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import Modal, {
  type ModalVariant
} from '../../../../src/shared/components/Modal/Modal';

describe('Modal', () => {
  it('does not render dialog when isOpen is false', () => {
    render(
      <Modal isOpen={false} onClose={vi.fn()}>
        Modal content
      </Modal>
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it.each([
    ['default role', undefined, 'dialog'],
    ['custom role', 'alertdialog' as const, 'alertdialog']
  ])('renders %s and sets aria-modal', (_, role, expectedRole) => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} role={role}>
        Modal content
      </Modal>
    );
    const dialog = screen.getByRole(expectedRole);
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
  });

  it('renders title and associates it with aria-labelledby', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="Test Title">
        Modal content
      </Modal>
    );
    const heading = screen.getByRole('heading', { name: 'Test Title' });
    expect(screen.getByRole('dialog')).toHaveAttribute(
      'aria-labelledby',
      heading.id
    );
  });

  it('uses explicit ariaLabelledBy when provided', () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        title="Custom ID Title"
        ariaLabelledBy="custom-modal-title"
      >
        Modal content
      </Modal>
    );
    expect(screen.getByRole('dialog')).toHaveAttribute(
      'aria-labelledby',
      'custom-modal-title'
    );
  });

  it('sets aria-describedby when provided', () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        ariaDescribedBy="custom-modal-description"
      >
        <p id="custom-modal-description">Detailed description</p>
      </Modal>
    );
    expect(screen.getByRole('dialog')).toHaveAttribute(
      'aria-describedby',
      'custom-modal-description'
    );
  });

  it('renders subtitle when provided', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} subtitle="Security Warning">
        Modal content
      </Modal>
    );
    expect(screen.getByText('Security Warning')).toBeInTheDocument();
  });

  it('renders icon badge when icon is provided', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} icon="warning">
        Modal content
      </Modal>
    );
    expect(
      screen.getByRole('dialog').querySelector('.modal-icon-badge')
    ).toBeInTheDocument();
  });

  it('hides close button when showCloseButton is false', () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        title="No Close Button"
        showCloseButton={false}
      >
        Modal content
      </Modal>
    );
    expect(
      screen.queryByRole('button', { name: 'Cerrar ventana' })
    ).not.toBeInTheDocument();
  });

  it('renders custom closeLabel on close button', () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        title="Custom Close Label"
        closeLabel="Descartar y volver"
      >
        Modal content
      </Modal>
    );
    expect(
      screen.getByRole('button', { name: 'Descartar y volver' })
    ).toBeInTheDocument();
  });

  it.each([
    [
      'close button',
      () => screen.getByRole('button', { name: 'Cerrar ventana' })
    ],
    [
      'overlay backdrop',
      () =>
        screen
          .getByRole('dialog')
          .parentElement?.querySelector(
            '.modal-overlay__backdrop'
          ) as HTMLElement
    ],
    [
      'Escape key',
      () => window,
      (el: HTMLElement | Window) => fireEvent.keyDown(el, { key: 'Escape' })
    ]
  ])(
    'calls onClose when interacting with %s',
    (_, getElement, fire = fireEvent.click) => {
      const onClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={onClose}>
          Modal content
        </Modal>
      );
      fire(getElement());
      expect(onClose).toHaveBeenCalledOnce();
    }
  );

  it.each([
    [
      'Escape key',
      () => window,
      (el: Element | Window) => fireEvent.keyDown(el, { key: 'Escape' })
    ],
    [
      'overlay click',
      () => screen.getByRole('dialog').parentElement as HTMLElement,
      fireEvent.click
    ]
  ])(
    'does not call onClose on %s when preventClose is true',
    (_, getElement, fire) => {
      const onClose = vi.fn();
      render(
        <Modal isOpen={true} onClose={onClose} preventClose={true}>
          Modal content
        </Modal>
      );
      fire(getElement());
      expect(onClose).not.toHaveBeenCalled();
    }
  );

  it('disables close button when preventClose is true', () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        title="Prevent Close"
        preventClose={true}
      >
        Modal content
      </Modal>
    );
    expect(
      screen.getByRole('button', { name: 'Cerrar ventana' })
    ).toBeDisabled();
  });

  it('does not call onClose when clicking inside dialog card', () => {
    const onClose = vi.fn();
    render(
      <Modal isOpen={true} onClose={onClose}>
        <div data-testid="modal-inner">Modal content</div>
      </Modal>
    );
    fireEvent.click(screen.getByTestId('modal-inner'));
    expect(onClose).not.toHaveBeenCalled();
  });

  it('locks body scroll to hidden when open and restores on unmount', () => {
    document.body.style.overflow = 'visible';
    const { unmount } = render(
      <Modal isOpen={true} onClose={vi.fn()}>
        Modal content
      </Modal>
    );
    expect(document.body.style.overflow).toBe('hidden');
    unmount();
    expect(document.body.style.overflow).toBe('visible');
  });

  it('renders footer when provided', () => {
    render(
      <Modal
        isOpen={true}
        onClose={vi.fn()}
        footer={<button type="button">Footer Action</button>}
      >
        Modal content
      </Modal>
    );
    expect(
      screen.getByRole('button', { name: 'Footer Action' })
    ).toBeInTheDocument();
  });

  it('applies custom maxWidth style to modal card', () => {
    render(
      <Modal isOpen={true} onClose={vi.fn()} maxWidth="640px">
        Modal content
      </Modal>
    );
    expect(screen.getByRole('dialog')).toHaveStyle({ maxWidth: '640px' });
  });

  it.each([
    ['default', 'modal-card--default'],
    ['danger', 'modal-card--danger'],
    ['warning', 'modal-card--warning'],
    ['info', 'modal-card--info']
  ] as const)(
    'applies %s variant modifier class',
    (variant: ModalVariant, expectedClass: string) => {
      render(
        <Modal isOpen={true} onClose={vi.fn()} variant={variant}>
          Variant content
        </Modal>
      );
      expect(screen.getByRole('dialog')).toHaveClass(expectedClass);
    }
  );

  it('restores focus to invoking element after closing dialog', () => {
    const triggerButton = document.createElement('button');
    triggerButton.textContent = 'Open Dialog';
    document.body.appendChild(triggerButton);
    triggerButton.focus();

    const { rerender } = render(
      <Modal isOpen={true} onClose={vi.fn()}>
        <button type="button">Inside Button</button>
      </Modal>
    );

    rerender(
      <Modal isOpen={false} onClose={vi.fn()}>
        <button type="button">Inside Button</button>
      </Modal>
    );

    expect(document.activeElement).toBe(triggerButton);
    document.body.removeChild(triggerButton);
  });
});

function stubContentHeight(scrollHeight: number): void {
  vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockReturnValue(200);
  vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(
    scrollHeight
  );
}

function scrollEdge(): Element | null {
  return screen.getByRole('dialog').querySelector('.modal-scroll-edge');
}

describe('Modal with content taller than the window', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('marks the edge of the content when it opens with hidden content', () => {
    stubContentHeight(500);
    const { rerender } = render(
      <Modal isOpen={false} onClose={vi.fn()}>
        Long text
      </Modal>
    );

    rerender(
      <Modal isOpen={true} onClose={vi.fn()}>
        Long text
      </Modal>
    );

    expect(scrollEdge()).toBeInTheDocument();
  });

  it('does not mark the edge when all the content is visible', () => {
    stubContentHeight(200);
    render(
      <Modal isOpen={true} onClose={vi.fn()}>
        Short text
      </Modal>
    );

    expect(scrollEdge()).not.toBeInTheDocument();
  });

  it('lets the keyboard reach long content without controls', () => {
    stubContentHeight(500);
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="Help">
        Long text
      </Modal>
    );

    const region = screen.getByRole('region', { name: 'Help' });
    expect(region).toHaveAttribute('tabindex', '0');

    fireEvent.keyDown(screen.getByRole('button', { name: 'Cerrar ventana' }), {
      key: 'Tab',
      shiftKey: true
    });
    expect(region).toHaveFocus();
  });

  it('adds no tab stop when the long content has its own controls', () => {
    stubContentHeight(500);
    render(
      <Modal isOpen={true} onClose={vi.fn()} title="Form">
        <input type="text" />
      </Modal>
    );

    expect(screen.queryByRole('region')).not.toBeInTheDocument();
  });
});
