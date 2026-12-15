import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Chrome,
  CircleCheck,
  CircleUserRound,
  KeyRound,
  Loader2,
  LogOut,
  MailWarning,
  X,
} from 'lucide-react';
import { t } from '../../i18n';
import { useAuthStore, type AuthNotice } from './useAuthStore';

type AuthMode = 'signIn' | 'create' | 'reset';

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

function noticeMessage(notice: AuthNotice): string {
  if (notice.kind === 'passwordResetSent') {
    return t('auth.passwordResetSent', { email: notice.email });
  }
  if (notice.kind === 'verificationSent') {
    return t('auth.verificationSent', { email: notice.email });
  }
  return t('auth.signedOutNotice');
}

/**
 * Native <dialog> sign-in surface. showModal() supplies the focus trap and background
 * inertness; Escape, the backdrop, and the close button all dismiss it and native focus
 * restoration returns to the header trigger.
 */
export function AuthDialog({ open, onClose }: AuthDialogProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const emailRef = useRef<HTMLInputElement | null>(null);
  const titleId = useId();
  const descriptionId = useId();
  const emailId = useId();
  const passwordId = useId();
  const [mode, setMode] = useState<AuthMode>('signIn');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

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
  const sendVerificationEmail = useAuthStore((s) => s.sendVerificationEmail);
  const signOut = useAuthStore((s) => s.signOut);

  const pending = pendingAction !== null;
  const signedIn = session === 'signedIn' && user !== null;
  const unavailable = initialized && !available;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  // showModal() focuses the first focusable element (the close button); put the caret in the
  // email field when the signed-out form is what the user came for.
  useEffect(() => {
    if (open && initialized && available && session === 'signedOut') {
      emailRef.current?.focus();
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
      return;
    }
    useAuthStore.getState().clearFeedback();
  }, [open]);

  useEffect(() => {
    if (signedIn) setPassword('');
  }, [signedIn]);

  const close = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close();
    onClose();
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
      : signedIn
        ? user.email
          ? t('auth.dialogAccountDescription', { email: user.email })
          : t('auth.dialogAccountDescriptionNoEmail')
        : mode === 'create'
          ? t('auth.dialogCreateDescription')
          : mode === 'reset'
            ? t('auth.dialogResetDescription')
            : t('auth.dialogSignInDescription');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!available || pending) return;
    if (mode === 'reset') {
      void sendPasswordReset(email);
    } else if (mode === 'create') {
      void createAccount(email, password);
    } else {
      void signInWithEmail(email, password);
    }
  };

  const HeadingIcon = signedIn ? CircleUserRound : unavailable ? AlertTriangle : KeyRound;

  return (
    <dialog
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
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
              <p className="micro-label">{t('auth.emailLabel')}</p>
              <p className="mt-1 truncate text-sm font-semibold text-paper">
                {user.email ?? user.displayName ?? t('auth.account')}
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
                onClick={() => void sendVerificationEmail()}
                className="btn btn-outline w-full py-2"
              >
                {pendingAction === 'verificationEmail' ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : (
                  <MailWarning className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {t('auth.sendVerification')}
              </button>
            )}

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
          </div>
        ) : (
          <form onSubmit={submit} aria-busy={pending} className="mt-5">
            <div className="space-y-3">
              <label htmlFor={emailId} className="block">
                <span className="micro-label block mb-1">{t('auth.emailLabel')}</span>
                <input
                  id={emailId}
                  ref={emailRef}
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

              {mode !== 'reset' && (
                <label htmlFor={passwordId} className="block">
                  <span className="micro-label block mb-1">{t('auth.passwordLabel')}</span>
                  <input
                    id={passwordId}
                    type="password"
                    required
                    minLength={mode === 'create' ? 6 : undefined}
                    autoComplete={mode === 'create' ? 'new-password' : 'current-password'}
                    className="field"
                    placeholder={
                      mode === 'create'
                        ? t('auth.passwordPlaceholderCreate')
                        : t('auth.passwordPlaceholderSignIn')
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    disabled={pending}
                  />
                </label>
              )}
            </div>

            <div className="mt-4 space-y-2">
              <button type="submit" disabled={pending} className="btn btn-primary w-full py-2">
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

            <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-ink-700 pt-3">
              {mode === 'signIn' ? (
                <>
                  <button
                    type="button"
                    onClick={() => setMode('create')}
                    className="text-xs font-semibold text-warm-400 transition-colors hover:text-paper"
                  >
                    {t('auth.switchToCreate')}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode('reset')}
                    className="text-xs font-semibold text-warm-400 transition-colors hover:text-paper"
                  >
                    {t('auth.forgotPassword')}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setMode('signIn')}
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

        {errorKey && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2 border border-red-500/30 bg-red-500/10 px-3 py-2"
          >
            <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-red-300" aria-hidden="true" />
            <p className="min-w-0 text-xs leading-relaxed text-red-200">{t(errorKey)}</p>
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
