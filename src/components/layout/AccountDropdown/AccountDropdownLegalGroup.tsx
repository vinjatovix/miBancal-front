import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

import { t } from '../../../i18n/core/t';
import { LEGAL_DOCUMENTS } from '../../../shared/legal/legalDocuments';

interface AccountDropdownLegalGroupProps {
  readonly onClose: () => void;
}

export function AccountDropdownLegalGroup({
  onClose
}: AccountDropdownLegalGroupProps): ReactNode {
  return (
    <>
      <hr className="account-dropdown__separator" />
      <fieldset
        aria-labelledby="account-dropdown-legal-label"
        className="account-dropdown__group"
      >
        <span
          id="account-dropdown-legal-label"
          className="account-dropdown__group-label"
        >
          {t('legal.nav.group')}
        </span>
        {LEGAL_DOCUMENTS.map((doc) => (
          <Link
            key={doc.id}
            to={doc.path}
            onClick={onClose}
            role="menuitem"
            tabIndex={-1}
            className="account-dropdown__item"
          >
            <span>{t(doc.labelKey)}</span>
          </Link>
        ))}
      </fieldset>
    </>
  );
}
