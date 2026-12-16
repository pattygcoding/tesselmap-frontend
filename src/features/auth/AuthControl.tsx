import { useEffect } from 'react';
import { CircleUserRound, Loader2, LogIn } from 'lucide-react';
import { t } from '../../i18n';
import { useAuthDialogStore } from './useAuthDialogStore';
import { useAuthStore } from './useAuthStore';

/** Header entry point: "Sign in" when signed out, the account name when signed in. */
export function AuthControl() {
  useEffect(() => {
    useAuthStore.getState().initialize();
  }, []);

  const openAuthDialog = useAuthDialogStore((s) => s.openAuthDialog);
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const pendingAction = useAuthStore((s) => s.pendingAction);
  const signedIn = session === 'signedIn';
  // Email is the username for every account (password and Google alike), so the header label
  // shows it consistently across providers.
  const label = signedIn
    ? user?.email?.trim() || user?.displayName?.trim() || t('auth.account')
    : t('auth.signIn');

  return (
    <button
      type="button"
      aria-label={signedIn ? t('auth.accountAria', { account: label }) : t('auth.signInAria')}
      onClick={openAuthDialog}
      className="btn btn-outline h-8 shrink-0 px-2.5 py-0 font-medium"
    >
      {pendingAction === 'signOut' ? (
        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
      ) : signedIn ? (
        <CircleUserRound className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span className="hidden max-w-40 truncate sm:inline">{label}</span>
    </button>
  );
}
