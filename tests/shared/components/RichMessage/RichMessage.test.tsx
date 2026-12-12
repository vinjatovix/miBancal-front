import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { RichMessage } from '../../../../src/shared/components/RichMessage/RichMessage';
import * as observability from '../../../../src/shared/observability/reportMissingTranslation';

describe('RichMessage', () => {
  it('renders complete message with provided slot elements in correct order', () => {
    const { container } = render(
      <RichMessage
        messageKey="consent.acceptance.label"
        slots={{
          terms: <a href="/terminos">Términos de Uso</a>,
          privacy: <a href="/privacidad">Política de Privacidad</a>
        }}
      />
    );

    const termsLink = screen.getByRole('link', { name: 'Términos de Uso' });
    const privacyLink = screen.getByRole('link', {
      name: 'Política de Privacidad'
    });

    expect(termsLink).toHaveAttribute('href', '/terminos');
    expect(privacyLink).toHaveAttribute('href', '/privacidad');
    expect(container.textContent).toBe(
      'Declaro que tengo al menos 14 años, acepto los Términos de Uso y he leído la Política de Privacidad'
    );
  });

  it('renders slot name as literal text and reports missing translation when slot is not provided', () => {
    const reportSpy = vi
      .spyOn(observability, 'reportMissingTranslation')
      .mockImplementation(() => {});

    const { container } = render(
      <RichMessage
        messageKey="consent.acceptance.label"
        slots={{
          terms: <a href="/terminos">Términos de Uso</a>
        }}
      />
    );

    expect(reportSpy).toHaveBeenCalledWith('consent.acceptance.label#privacy');
    expect(container.textContent).toContain('{privacy}');

    reportSpy.mockRestore();
  });
});
