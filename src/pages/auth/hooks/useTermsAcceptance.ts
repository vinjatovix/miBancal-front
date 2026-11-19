import { useCallback, useState } from 'react';

export interface TermsAcceptance {
  readonly accepted: boolean;
  readonly touched: boolean;
  readonly showError: boolean;
  readonly setAccepted: (value: boolean) => void;
  readonly markTouched: () => void;
}

export function useTermsAcceptance(): TermsAcceptance {
  const [accepted, setAccepted] = useState(false);
  const [touched, setTouched] = useState(false);

  const acceptTerms = useCallback((value: boolean) => {
    setAccepted(value);
    setTouched(true);
  }, []);

  const markTouched = useCallback(() => {
    setTouched(true);
  }, []);

  return {
    accepted,
    touched,
    showError: touched && !accepted,
    setAccepted: acceptTerms,
    markTouched
  };
}
