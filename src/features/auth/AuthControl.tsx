import { useEffect } from 'react';
import { CircleUserRound, Loader2, LogIn } from 'lucide-react';
import { t, type MessageKey } from '@/i18n';
import type { AccountPlanId } from './authApi';
import { useAuthDialogStore } from './useAuthDialogStore';
import { useAuthStore } from './useAuthStore';

const PLAN_TAG_KEYS: Record<AccountPlanId, MessageKey> = {
  free: 'auth.planTag.free',
  pro_monthly: 'auth.planTag.proMonthly',
  credits_400: 'auth.planTag.pack400',
  credits_700: 'auth.planTag.pack700',
  admin: 'auth.planTag.admin',
};

/** Header entry point: "Sign in" when signed out, the account name + plan tag when signed in. */
export function AuthControl() {
  useEffect(() => {
    useAuthStore.getState().initialize();
  }, []);

  const openAuthDialog = useAuthDialogStore((s) => s.openAuthDialog);
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const pendingAction = useAuthStore((s) => s.pendingAction);
  const signedIn = session === 'signedIn';
  // Email is the username for every account (password and Google alike), so the header label
  // shows it consistently across providers.
  const label = signedIn
    ? user?.email?.trim() || user?.displayName?.trim() || t('auth.account')
    : t('auth.signIn');
  const planKey = signedIn && profile ? PLAN_TAG_KEYS[profile.planId] : null;
  const planLabel = planKey ? t(planKey) : null;
  const paidPlan = profile ? profile.planId !== 'free' : false;

  const ariaLabel = signedIn
    ? planLabel
      ? t('auth.accountAriaWithPlan', { account: label, plan: planLabel })
      : t('auth.accountAria', { account: label })
    : t('auth.signInAria');

  return (
    <button
      type="button"
      aria-label={ariaLabel}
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
      <span className="hidden max-w-40 truncate sm:inline">{label}</span>{' '}
      {planKey && planLabel && (
        <span
          className={`chip hidden shrink-0 md:inline-flex ${paidPlan ? 'chip-accent' : ''}`}
          title={t('auth.planTagHint', { plan: planLabel })}
        >
          {planLabel}
        </span>
      )}
    </button>
  );
}
