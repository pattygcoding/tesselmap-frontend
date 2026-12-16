import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Chrome,
  CircleCheck,
  CircleUserRound,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  MailWarning,
  Trash2,
  X,
} from 'lucide-react';
import { t, type MessageKey } from '@/i18n';
import { trapDialogTabKey } from '@/lib/dialogFocus';
import type { RegisterAccountPayload } from './authApi';
import {
  PASSWORD_MIN_LENGTH,
  isValidEmail,
  isValidPassword,
  isValidPhoneNumber,
} from './authValidation';
import { useAuthStore, type AuthNotice } from './useAuthStore';
import { useAccountCreationDisabled, usePricingStore } from '@/features/billing/usePricingStore';

type AuthMode = 'signIn' | 'create' | 'reset';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

function noticeMessage(notice: AuthNotice): string {
  if (notice.kind === 'accountCreated') return t('auth.accountCreated', { email: notice.email });
  if (notice.kind === 'passwordResetSent') return t('auth.passwordResetSent', { email: notice.email });
  if (notice.kind === 'verificationSent') return t('auth.verificationSent', { email: notice.email });
  if (notice.kind === 'passwordUpdated') return t('auth.passwordUpdated');
  if (notice.kind === 'accountDeleted') return t('auth.accountDeleted');
  return t('auth.signedOutNotice');
}

interface RegistrationValues {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  acceptedTerms: boolean;
  confirmedAge: boolean;
}

/** First invalid registration field (same rules as the backend), or null when complete. */
function registrationFieldError(values: RegistrationValues): MessageKey | null {
  if (!values.firstName.trim() || !values.lastName.trim() || !values.email.trim()) {
    return 'auth.errors.registrationFieldsRequired';
  }
  if (!isValidEmail(values.email)) return 'auth.errors.invalidEmail';
  if (!isValidPhoneNumber(values.phone)) return 'auth.errors.invalidPhone';
  if (!isValidPassword(values.password)) return 'auth.errors.weakPassword';
  if (!values.acceptedTerms) return 'auth.errors.acceptTermsRequired';
  if (!values.confirmedAge) return 'auth.errors.ageConfirmationRequired';
  return null;
}

interface PasswordInputProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggle: () => void;
  placeholder: string;
  autoComplete: string;
  disabled: boolean;
  minLength?: number;
}

/** Password input with the show/hide toggle (lucide Eye/EyeOff). */
function PasswordInput({
  id,
  value,
  onChange,
  show,
  onToggle,
  placeholder,
  autoComplete,
  disabled,
  minLength,
}: PasswordInputProps) {
  const toggleLabel = show ? t('auth.hidePassword') : t('auth.showPassword');
  return (
    <div className="relative">
      <input
        id={id}
        type={show ? 'text' : 'password'}
        required
        minLength={minLength}
        autoComplete={autoComplete}
        className="field pe-10"
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        disabled={disabled}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={toggleLabel}
        title={toggleLabel}
        className="btn btn-ghost absolute end-1 top-1/2 h-7 w-7 -translate-y-1/2 p-0"
      >
        {show ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

/**
 * Native <dialog> sign-in surface. showModal() supplies the focus trap and background
 * inertness; Escape, the backdrop, and the close button all dismiss it and native focus
 * restoration returns to the header trigger.
 */
export function AuthDialog({ open, onClose }: AuthDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const identifierRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const identifierId = useId();
  const emailId = useId();
  const firstNameId = useId();
  const lastNameId = useId();
  const phoneId = useId();
  const passwordId = useId();
  const regPasswordId = useId();
  const currentPasswordId = useId();
  const newPasswordId = useId();
  const confirmUsernameId = useId();
  const ageCheckboxId = useId();
  const termsCheckboxId = useId();

  const [mode, setMode] = useState<AuthMode>('signIn');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [confirmedAge, setConfirmedAge] = useState(false);
  const [honeypot, setHoneypot] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmUsername, setConfirmUsername] = useState('');
  const [localErrorKey, setLocalErrorKey] = useState<MessageKey | null>(null);

  const initialized = useAuthStore((s) => s.initialized);
  const available = useAuthStore((s) => s.available);
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const pendingAction = useAuthStore((s) => s.pendingAction);
  const errorKey = useAuthStore((s) => s.errorKey);
  const notice = useAuthStore((s) => s.notice);
  const signInWithEmail = useAuthStore((s) => s.signInWithEmail);
  const createAccount = useAuthStore((s) => s.createAccount);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);
  const sendPasswordReset = useAuthStore((s) => s.sendPasswordReset);
  const resendVerificationEmail = useAuthStore((s) => s.resendVerificationEmail);
  const sendVerificationEmail = useAuthStore((s) => s.sendVerificationEmail);
  const updatePassword = useAuthStore((s) => s.updatePassword);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const signOut = useAuthStore((s) => s.signOut);
  const accountCreationDisabled = useAccountCreationDisabled();
  const refreshPricing = usePricingStore((s) => s.refresh);

  const pending = pendingAction !== null;
  const signedIn = session === 'signedIn' && user !== null;
  const unavailable = initialized && !available;
  const shownErrorKey = localErrorKey ?? errorKey;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  // showModal() focuses the first focusable element (the close button); put the caret in the
  // identifier field when the signed-out form is what the user came for.
  useEffect(() => {
    if (open && initialized && available && session === 'signedOut') {
      identifierRef.current?.focus();
    }
  }, [open, initialized, available, session]);

  useEffect(() => {
    const dialog = dialogRef.current;
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  useEffect(() => {
    if (!open) {
      setPassword('');
      setRegPassword('');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmUsername('');
      setLocalErrorKey(null);
      return;
    }
    useAuthStore.getState().clearFeedback();
  }, [open]);

  useEffect(() => {
    if (signedIn) {
      setPassword('');
      setRegPassword('');
    }
  }, [signedIn]);

  // A server-side PRICING_UNAVAILABLE rejection means the catalog changed under us: re-check it
  // so the create-account controls lock immediately, exactly like the pricing notice explains.
  useEffect(() => {
    if (errorKey === 'auth.errors.pricingUnavailable') void refreshPricing();
  }, [errorKey, refreshPricing]);

  const close = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    onClose();
  };

  const goToMode = (next: AuthMode) => {
    setLocalErrorKey(null);
    useAuthStore.getState().clearFeedback();
    setMode(next);
  };

  const submitSignIn = () => {
    if (!available || pending) return;
    setLocalErrorKey(null);
    if (!identifier.trim() || !password) {
      setLocalErrorKey('auth.errors.loginFieldsRequired');
      return;
    }
    void signInWithEmail(identifier, password);
  };

  const submitCreate = async () => {
    if (!available || pending || accountCreationDisabled) return;
    const validation = registrationFieldError({
      firstName,
      lastName,
      email,
      phone,
      password: regPassword,
      acceptedTerms,
      confirmedAge,
    });
    if (validation) {
      setLocalErrorKey(validation);
      return;
    }
    setLocalErrorKey(null);
    const payload: RegisterAccountPayload = {
      password: regPassword,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      phoneNumber: phone.trim(),
      acceptedTerms,
      confirmedAge,
      _gotcha: honeypot,
    };
    await createAccount(payload);
    if (useAuthStore.getState().notice?.kind === 'accountCreated') {
      setMode('signIn');
      setIdentifier(email.trim());
      setPassword('');
      setRegPassword('');
      setAcceptedTerms(false);
      setConfirmedAge(false);
    }
  };

  const submitReset = () => {
    if (!available || pending) return;
    setLocalErrorKey(null);
    if (!isValidEmail(email)) {
      setLocalErrorKey('auth.errors.invalidEmail');
      return;
    }
    void sendPasswordReset(email);
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mode === 'reset') {
      submitReset();
      return;
    }
    if (mode === 'create') {
      void submitCreate();
      return;
    }
    submitSignIn();
  };

  const submitUpdatePassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!available || pending) return;
    setLocalErrorKey(null);
    if (!currentPassword) {
      setLocalErrorKey('auth.errors.currentPasswordRequired');
      return;
    }
    if (!newPassword) {
      setLocalErrorKey('auth.errors.newPasswordRequired');
      return;
    }
    if (!isValidPassword(newPassword)) {
      setLocalErrorKey('auth.errors.weakPassword');
      return;
    }
    await updatePassword(currentPassword, newPassword);
    if (useAuthStore.getState().notice?.kind === 'passwordUpdated') {
      setCurrentPassword('');
      setNewPassword('');
    }
  };

  const onResendVerification = () => {
    if (pending) return;
    if (signedIn) {
      void sendVerificationEmail();
      return;
    }
    void resendVerificationEmail(email.trim() || identifier.trim());
  };

  const submitDeleteAccount = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!available || pending) return;
    setLocalErrorKey(null);
    if (!confirmUsername.trim()) {
      setLocalErrorKey('auth.errors.deleteAccountConfirmMismatch');
      return;
    }
    await deleteAccount(confirmUsername);
    if (useAuthStore.getState().notice?.kind === 'accountDeleted') {
      setConfirmUsername('');
    }
  };

  const title = !initialized
    ? t('auth.dialogSignInTitle')
    : unavailable
      ? t('auth.unconfiguredTitle')
      : signedIn
        ? t('auth.dialogAccountTitle')
        : mode === 'create'
          ? t('auth.dialogCreateTitle')
          : mode === 'reset'
            ? t('auth.dialogResetTitle')
            : t('auth.dialogSignInTitle');

  const description = !initialized
    ? t('auth.initializing')
    : unavailable
      ? t('auth.unconfiguredBody')
      : signedIn && user
        ? user.email
          ? t('auth.dialogAccountDescription', { email: user.email })
          : t('auth.dialogAccountDescriptionNoEmail')
        : mode === 'create'
          ? t('auth.dialogCreateDescription')
          : mode === 'reset'
            ? t('auth.dialogResetDescription')
            : t('auth.dialogSignInDescription');

  const HeadingIcon = signedIn ? CircleUserRound : unavailable ? AlertTriangle : KeyRound;

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onKeyDown={(event) => trapDialogTabKey(event, dialogRef.current)}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) onClose();
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto border border-ink-600 bg-ink-900 p-0 text-paper-dim shadow-2xl backdrop:bg-ink-950/80"
    >
      <div aria-hidden="true" className="h-1.5 bg-mean-500" />
      <div className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3">
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-mean-500/40 bg-mean-500/10 text-mean-300">
              <HeadingIcon className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2 id={titleId} className="text-lg font-bold tracking-tight text-paper">
                {title}
              </h2>
              <p id={descriptionId} className="mt-1 text-xs leading-relaxed text-warm-400">
                {description}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={t('auth.close')}
            title={t('auth.close')}
            className="btn btn-ghost h-8 w-8 shrink-0 p-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {!initialized ? (
          <p className="mt-5 flex items-center gap-2 text-xs text-warm-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            {t('auth.initializing')}
          </p>
        ) : unavailable ? null : signedIn && user ? (
          <div className="mt-5 space-y-3">
            <div className="border border-ink-700 bg-ink-850 p-3">
              <p className="micro-label">{t('auth.usernameLabel')}</p>
              <p className="mt-1 truncate text-sm font-semibold text-paper">
                {user.email?.trim() || user.displayName?.trim() || t('auth.account')}
              </p>
              <p
                className={`mt-2 inline-flex items-center gap-1.5 text-xs ${
                  user.emailVerified ? 'text-mean-200' : 'text-warm-400'
                }`}
              >
                {user.emailVerified ? (
                  <CircleCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <MailWarning className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {user.emailVerified ? t('auth.verified') : t('auth.unverified')}
              </p>
            </div>

            {!user.emailVerified && user.email && (
              <button
                type="button"
                disabled={pending}
                onClick={onResendVerification}
                className="btn btn-outline w-full py-2"
              >
                {pendingAction === 'verificationEmail' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <MailWarning className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {pendingAction === 'verificationEmail'
                  ? t('auth.resendingVerification')
                  : t('auth.sendVerification')}
              </button>
            )}

            <form
              onSubmit={submitUpdatePassword}
              aria-busy={pending}
              className="space-y-3 border border-ink-700 bg-ink-850 p-3"
            >
              <label htmlFor={currentPasswordId} className="block">
                <span className="micro-label block mb-1">{t('auth.currentPasswordLabel')}</span>
                <input
                  id={currentPasswordId}
                  type="password"
                  required
                  autoComplete="current-password"
                  className="field"
                  placeholder={t('auth.currentPasswordPlaceholder')}
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  disabled={pending}
                />
              </label>
              <label htmlFor={newPasswordId} className="block">
                <span className="micro-label block mb-1">{t('auth.newPasswordLabel')}</span>
                <input
                  id={newPasswordId}
                  type="password"
                  required
                  minLength={PASSWORD_MIN_LENGTH}
                  autoComplete="new-password"
                  className="field"
                  placeholder={t('auth.newPasswordPlaceholder')}
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  disabled={pending}
                />
              </label>
              <button type="submit" disabled={pending} className="btn btn-outline w-full py-2">
                {pendingAction === 'passwordUpdate' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {pendingAction === 'passwordUpdate'
                  ? t('auth.updatingPassword')
                  : t('auth.updatePasswordAction')}
              </button>
            </form>

            <button
              type="button"
              disabled={pending}
              onClick={() => void signOut()}
              className="btn btn-primary w-full py-2"
            >
              {pendingAction === 'signOut' ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {pendingAction === 'signOut' ? t('auth.signingOut') : t('auth.signOut')}
            </button>

            <form
              onSubmit={submitDeleteAccount}
              aria-busy={pending}
              className="space-y-3 border border-red-500/30 bg-red-500/5 p-3"
            >
              <div>
                <p className="micro-label">{t('auth.deleteAccountTitle')}</p>
                <p className="mt-1 text-xs leading-relaxed text-warm-400">{t('auth.deleteAccountHint')}</p>
              </div>
              <label htmlFor={confirmUsernameId} className="block">
                <span className="micro-label block mb-1">{t('auth.deleteAccountConfirmLabel')}</span>
                <input
                  id={confirmUsernameId}
                  type="text"
                  required
                  autoComplete="off"
                  className="field"
                  placeholder={t('auth.deleteAccountConfirmPlaceholder')}
                  value={confirmUsername}
                  onChange={(event) => setConfirmUsername(event.target.value)}
                  disabled={pending}
                />
              </label>
              <button type="submit" disabled={pending} className="btn btn-danger w-full py-2">
                {pendingAction === 'accountDelete' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {pendingAction === 'accountDelete'
                  ? t('auth.deletingAccount')
                  : t('auth.deleteAccountAction')}
              </button>
            </form>
          </div>
        ) : (
          <form onSubmit={submit} aria-busy={pending} className="mt-5">
            {mode === 'reset' ? (
              <div className="space-y-3">
                <label htmlFor={emailId} className="block">
                  <span className="micro-label block mb-1">{t('auth.emailLabel')}</span>
                  <input
                    id={emailId}
                    type="email"
                    required
                    autoComplete="email"
                    className="field"
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={pending}
                  />
                </label>
              </div>
            ) : mode === 'create' ? (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <label htmlFor={firstNameId} className="block">
                    <span className="micro-label block mb-1">{t('auth.firstNameLabel')}</span>
                    <input
                      id={firstNameId}
                      type="text"
                      required
                      autoComplete="given-name"
                      className="field"
                      placeholder={t('auth.firstNamePlaceholder')}
                      value={firstName}
                      onChange={(event) => setFirstName(event.target.value)}
                      disabled={pending}
                    />
                  </label>
                  <label htmlFor={lastNameId} className="block">
                    <span className="micro-label block mb-1">{t('auth.lastNameLabel')}</span>
                    <input
                      id={lastNameId}
                      type="text"
                      required
                      autoComplete="family-name"
                      className="field"
                      placeholder={t('auth.lastNamePlaceholder')}
                      value={lastName}
                      onChange={(event) => setLastName(event.target.value)}
                      disabled={pending}
                    />
                  </label>
                </div>
                <label htmlFor={emailId} className="block">
                  <span className="micro-label block mb-1">{t('auth.emailLabel')}</span>
                  <input
                    id={emailId}
                    type="email"
                    required
                    autoComplete="email"
                    className="field"
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    disabled={pending}
                  />
                </label>
                <label htmlFor={phoneId} className="block">
                  <span className="micro-label block mb-1">{t('auth.phoneLabel')}</span>
                  <input
                    id={phoneId}
                    type="tel"
                    autoComplete="tel"
                    className="field"
                    placeholder={t('auth.phonePlaceholder')}
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    disabled={pending}
                  />
                </label>
                <label htmlFor={regPasswordId} className="block">
                  <span className="micro-label block mb-1">{t('auth.passwordLabel')}</span>
                  <PasswordInput
                    id={regPasswordId}
                    value={regPassword}
                    onChange={setRegPassword}
                    show={showRegPassword}
                    onToggle={() => setShowRegPassword((value) => !value)}
                    placeholder={t('auth.passwordPlaceholderCreate')}
                    autoComplete="new-password"
                    disabled={pending}
                    minLength={PASSWORD_MIN_LENGTH}
                  />
                </label>
                <div aria-hidden="true" className="hidden">
                  <input
                    type="text"
                    name="_gotcha"
                    tabIndex={-1}
                    autoComplete="off"
                    value={honeypot}
                    onChange={(event) => setHoneypot(event.target.value)}
                  />
                </div>
                <label htmlFor={ageCheckboxId} className="flex cursor-pointer items-start gap-2.5 pt-1">
                  <input
                    id={ageCheckboxId}
                    type="checkbox"
                    required
                    checked={confirmedAge}
                    onChange={(event) => setConfirmedAge(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <span className="min-w-0 text-xs leading-relaxed text-warm-400">
                    {t('auth.ageConfirmation')}
                  </span>
                </label>
                <label htmlFor={termsCheckboxId} className="flex cursor-pointer items-start gap-2.5">
                  <input
                    id={termsCheckboxId}
                    type="checkbox"
                    required
                    checked={acceptedTerms}
                    onChange={(event) => setAcceptedTerms(event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0"
                  />
                  <span className="min-w-0 text-xs leading-relaxed text-warm-400">
                    {t('auth.termsAgreement')}
                  </span>
                </label>
              </div>
            ) : (
              <div className="space-y-3">
                <label htmlFor={identifierId} className="block">
                  <span className="micro-label block mb-1">{t('auth.identifierLabel')}</span>
                  <input
                    id={identifierId}
                    ref={identifierRef}
                    type="text"
                    required
                    autoComplete="username"
                    className="field"
                    placeholder={t('auth.identifierPlaceholder')}
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    disabled={pending}
                  />
                </label>
                <label htmlFor={passwordId} className="block">
                  <span className="micro-label block mb-1">{t('auth.passwordLabel')}</span>
                  <PasswordInput
                    id={passwordId}
                    value={password}
                    onChange={setPassword}
                    show={showPassword}
                    onToggle={() => setShowPassword((value) => !value)}
                    placeholder={t('auth.passwordPlaceholderSignIn')}
                    autoComplete="current-password"
                    disabled={pending}
                  />
                </label>
              </div>
            )}

            <div className="mt-4 space-y-2">
              <button
                type="submit"
                disabled={pending || (mode === 'create' && accountCreationDisabled)}
                className="btn btn-primary w-full py-2"
              >
                {pendingAction === 'emailSignIn' ||
                pendingAction === 'emailSignUp' ||
                pendingAction === 'passwordReset' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {mode === 'reset'
                  ? pendingAction === 'passwordReset'
                    ? t('auth.sendingReset')
                    : t('auth.sendResetAction')
                  : mode === 'create'
                    ? pendingAction === 'emailSignUp'
                      ? t('auth.creatingAccount')
                      : t('auth.createAction')
                    : pendingAction === 'emailSignIn'
                      ? t('auth.signingIn')
                      : t('auth.signInAction')}
              </button>

              {mode !== 'reset' && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => void signInWithGoogle()}
                  className="btn btn-outline w-full py-2"
                >
                  {pendingAction === 'googleSignIn' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <Chrome className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {pendingAction === 'googleSignIn'
                    ? t('auth.signingInWithGoogle')
                    : t('auth.continueWithGoogle')}
                </button>
              )}
            </div>

            {accountCreationDisabled && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 border border-amber-500/30 bg-amber-500/10 px-3 py-2"
              >
                <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                <div className="min-w-0 space-y-2">
                  <p className="text-xs leading-relaxed text-amber-200">
                    {t('pricing.accountCreationDisabled')}
                  </p>
                  <button
                    type="button"
                    onClick={() => void refreshPricing()}
                    className="btn btn-outline px-2.5 py-1 text-xs"
                  >
                    {t('pricing.status.retry')}
                  </button>
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-ink-700 pt-3">
              {mode === 'signIn' ? (
                <>
                  <button
                    type="button"
                    disabled={accountCreationDisabled}
                    onClick={() => goToMode('create')}
                    className="text-xs font-semibold text-warm-400 transition-colors hover:text-paper disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t('auth.switchToCreate')}
                  </button>
                  <button
                    type="button"
                    onClick={() => goToMode('reset')}
                    className="text-xs font-semibold text-warm-400 transition-colors hover:text-paper"
                  >
                    {t('auth.forgotPassword')}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => goToMode('signIn')}
                  className="text-xs font-semibold text-warm-400 transition-colors hover:text-paper"
                >
                  {mode === 'create' ? t('auth.switchToSignIn') : t('auth.backToSignIn')}
                </button>
              )}
              <button
                type="button"
                onClick={close}
                className="text-xs font-semibold text-warm-400 transition-colors hover:text-paper"
              >
                {t('auth.close')}
              </button>
            </div>
          </form>
        )}

        {shownErrorKey && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 border border-red-500/30 bg-red-500/10 px-3 py-2"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
            <div className="min-w-0 space-y-2">
              <p className="text-xs leading-relaxed text-red-200">{t(shownErrorKey)}</p>
              {!signedIn && shownErrorKey === 'auth.errors.emailVerificationRequired' && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={onResendVerification}
                  className="btn btn-outline px-2.5 py-1 text-xs"
                >
                  {pendingAction === 'verificationEmail' ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <MailWarning className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {pendingAction === 'verificationEmail'
                    ? t('auth.resendingVerification')
                    : t('auth.resendVerification')}
                </button>
              )}
            </div>
          </div>
        )}

        {notice && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2 border border-mean-500/30 bg-mean-500/10 px-3 py-2"
          >
            <CircleCheck className="h-3.5 w-3.5 shrink-0 text-mean-300" aria-hidden="true" />
            <p className="min-w-0 text-xs leading-relaxed text-mean-200">{noticeMessage(notice)}</p>
          </div>
        )}
      </div>
    </dialog>
  );
}


