import type { ChangeEvent, ReactNode } from 'react';

import { LegalLink } from '../../../components/legal/LegalLink/LegalLink';
import { t } from '../../../i18n/core/t';
import { RichMessage } from '../../../shared/components/RichMessage/RichMessage';
import './termsAcceptanceField.css';

interface TermsAcceptanceFieldProps {
  readonly id: string;
  readonly checked: boolean;
  readonly showError: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly onBlur: () => void;
  readonly disabled?: boolean;
}

export function TermsAcceptanceField({
  id,
  checked,
  showError,
  onChange,
  onBlur,
  disabled = false
}: TermsAcceptanceFieldProps): ReactNode {
  const handleChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onChange(event.target.checked);
  };

  return (
    <div className="auth-field auth-checkbox-field">
      <div className="auth-checkbox-row">
        <input
          id={id}
          type="checkbox"
          name="acceptTerms"
          required
          checked={checked}
          disabled={disabled}
          aria-invalid={showError}
          aria-labelledby={`${id}-label`}
          aria-describedby={`${id}-error`}
          onChange={handleChange}
          onBlur={onBlur}
        />
        <span id={`${id}-label`} className="auth-checkbox-label">
          <RichMessage
            messageKey="consent.acceptance.label"
            slots={{
              terms: (
                <LegalLink documentId="termsOfUse" openInNewTab>
                  {t('consent.links.terms')}
                </LegalLink>
              ),
              privacy: (
                <LegalLink documentId="privacyPolicy" openInNewTab>
                  {t('consent.links.privacy')}
                </LegalLink>
              )
            }}
          />
        </span>
      </div>
      <span id={`${id}-error`} className="auth-error-text" aria-live="polite">
        {showError ? t('consent.acceptance.required') : ''}
      </span>
    </div>
  );
}
