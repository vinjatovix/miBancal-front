import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type SubmitEvent
} from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { useReportedNavigate } from '../../shared/observability/useReportedNavigate';

import { t } from '../../i18n/core/t';
import { useAuth } from '../../shared/auth/useAuth';
import { validateRegisterForm } from '../../shared/auth/validation';
import { ApiError } from '../../shared/errors/ApiError';
import { TERMS_OF_USE_VERSION } from '../../shared/legal/legalDocuments';
import { normalizeScrollY } from '../../shared/scroll/normalizeScrollY';
import { useToast } from '../../shared/toast/useToast';
import type { LoginNavigationState } from '../../types/auth';
import './authPages.css';
import PasswordField from './components/PasswordField';
import PasswordStrengthBar from './components/PasswordStrengthBar';
import { PrivacyNotice } from './components/PrivacyNotice';
import RegisterSuccess from './components/RegisterSuccess';
import { RegisterSubmit } from './components/RegisterSubmit';
import { SsoSection } from './components/SsoSection';
import { TermsAcceptanceField } from './components/TermsAcceptanceField';
import { useTermsAcceptance } from './hooks/useTermsAcceptance';
import { resolveAuthErrorText } from './utils/authErrorText';
import { resolveRedirectDestination } from './utils/destination';
import { classifySsoError } from './utils/ssoError';

type FormField = 'email' | 'username' | 'password' | 'repeatPassword';

export default function Register() {
  const { isAuthenticated, register, googleLogin } = useAuth();
  const { dismissAll, showErrorToast } = useToast();
  const navigate = useReportedNavigate('register');
  const location = useLocation();

  const navState = location.state as LoginNavigationState | null;

  const [formData, setFormData] = useState<Record<FormField, string>>({
    email: '',
    username: '',
    password: '',
    repeatPassword: ''
  });
  const [touched, setTouched] = useState<Partial<Record<FormField, boolean>>>(
    {}
  );
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isFormValid = Object.keys(validateRegisterForm(formData)).length === 0;
  const terms = useTermsAcceptance();
  const showSubmitHint = isFormValid && !terms.accepted;

  const destination = resolveRedirectDestination(location.state);
  const scrollY = normalizeScrollY(navState?.scrollY);
  const restoreScrollState = useMemo(
    () => (scrollY !== undefined ? { restoreScrollY: scrollY } : undefined),
    [scrollY]
  );

  const purgedRef = useRef(false);
  useEffect(() => {
    const ssoErr = navState?.ssoError ?? navState?.error;
    if (!purgedRef.current && ssoErr) {
      purgedRef.current = true;
      showErrorToast(ssoErr);
      navigate(location.pathname, {
        replace: true,
        state: { from: navState?.from, scrollY: navState?.scrollY }
      });
    }
  }, [location.pathname, navState, navigate, showErrorToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setFieldErrors(validateRegisterForm(formData));
    }, 250);

    return () => clearTimeout(timer);
  }, [formData]);

  const handleGoogleCredential = useCallback(
    async (idToken: string) => {
      dismissAll();
      try {
        await googleLogin({
          idToken,
          acceptedTermsVersion: TERMS_OF_USE_VERSION
        });
        navigate(destination, { replace: true, state: restoreScrollState });
      } catch (error) {
        showErrorToast(classifySsoError(error, 'google'));
      }
    },
    [
      googleLogin,
      destination,
      restoreScrollState,
      navigate,
      dismissAll,
      showErrorToast
    ]
  );

  if (isAuthenticated) {
    return <Navigate to={destination} replace state={restoreScrollState} />;
  }

  const updateField = (field: FormField, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const markTouched = (field: FormField) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleSubmit = async (event: SubmitEvent) => {
    event.preventDefault();
    dismissAll();

    const errors = validateRegisterForm(formData);
    setFieldErrors(errors);
    setTouched({
      email: true,
      username: true,
      password: true,
      repeatPassword: true
    });

    if (Object.keys(errors).length > 0) return;

    if (!terms.accepted) {
      terms.markTouched();
      return;
    }

    setIsSubmitting(true);
    try {
      const id = crypto.randomUUID();
      await register({
        id,
        ...formData,
        acceptedTermsVersion: TERMS_OF_USE_VERSION
      });
      setIsSubmitted(true);
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setFieldErrors((prev) => ({ ...prev, username: 'taken' }));
        return;
      }
      showErrorToast(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getFieldErrorText = (field: FormField): string | null => {
    if (!touched[field]) return null;
    const errorKey = fieldErrors[field];
    if (field === 'password' && errorKey !== 'required') return null;
    if (errorKey === 'required' && formData[field].trim() !== '') return null;
    return resolveAuthErrorText(errorKey, field);
  };

  const renderFieldError = (field: FormField) => {
    const errorText = getFieldErrorText(field);
    return errorText ? (
      <span className="auth-error-text">{errorText}</span>
    ) : null;
  };

  if (isSubmitted) {
    return <RegisterSuccess />;
  }

  return (
    <div className="auth-container">
      <h1 className="auth-title">{t('auth.register')}</h1>

      <form
        className="auth-form"
        onSubmit={handleSubmit}
        method="post"
        noValidate
      >
        <div className="auth-field">
          <label htmlFor="reg-email" className="auth-label">
            {t('auth.email')}
          </label>
          <input
            id="reg-email"
            name="email"
            type="email"
            value={formData.email}
            onChange={(e) => updateField('email', e.target.value)}
            onBlur={() => markTouched('email')}
            className={`auth-input ${getFieldErrorText('email') ? 'auth-input-error' : ''}`}
            autoComplete="email"
            inputMode="email"
          />
          {renderFieldError('email')}
        </div>

        <div className="auth-field">
          <label htmlFor="reg-username" className="auth-label">
            {t('auth.username')}
          </label>
          <input
            id="reg-username"
            name="username"
            type="text"
            value={formData.username}
            onChange={(e) => updateField('username', e.target.value)}
            onBlur={() => markTouched('username')}
            className={`auth-input ${getFieldErrorText('username') ? 'auth-input-error' : ''}`}
            autoComplete="nickname"
          />
          {renderFieldError('username')}
        </div>

        <PasswordField
          id="reg-password"
          name="password"
          label={t('auth.password')}
          value={formData.password}
          onChange={(value) => updateField('password', value)}
          onBlur={() => markTouched('password')}
          autoComplete="new-password"
          error={getFieldErrorText('password')}
        >
          <PasswordStrengthBar password={formData.password} />
          <span className="auth-field-hint">
            {t('auth.password_requirements')}
          </span>
        </PasswordField>

        <PasswordField
          id="reg-repeat-password"
          name="repeatPassword"
          label={t('auth.repeat_password')}
          value={formData.repeatPassword}
          onChange={(value) => updateField('repeatPassword', value)}
          onBlur={() => markTouched('repeatPassword')}
          autoComplete="new-password"
          error={getFieldErrorText('repeatPassword')}
        />

        <TermsAcceptanceField
          id="reg-terms"
          checked={terms.accepted}
          showError={terms.showError}
          onChange={terms.setAccepted}
          onBlur={terms.markTouched}
        />

        <PrivacyNotice />

        <RegisterSubmit
          showHint={showSubmitHint}
          disabled={!isFormValid || !terms.accepted || isSubmitting}
        />
      </form>

      <SsoSection
        onGoogleCredential={handleGoogleCredential}
        disabled={isSubmitting}
      />

      <div className="auth-footer">
        <Link to="/login" state={location.state} className="auth-footer-link">
          {t('auth.has_account')}
        </Link>
      </div>
    </div>
  );
}
