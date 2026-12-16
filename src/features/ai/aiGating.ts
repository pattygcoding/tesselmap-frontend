import type { MessageKey } from '../../i18n';
import type { AiEntitlement } from './aiStreamClient';

export type AiEntitlementStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface AiGateInput {
  signedIn: boolean;
  status: AiEntitlementStatus;
  entitlement: AiEntitlement | null;
}

export interface AiGate {
  /** True while Generate must stay disabled (signed out, checking, failed, or denied). */
  locked: boolean;
  /** Copy explaining the locked state; null when generation is allowed. */
  messageKey: MessageKey | null;
  showSignIn: boolean;
}

/**
 * Single decision point for the prompt panel's paid-plan gate. The backend is the security
 * boundary; this keeps the UI honest and stops blocked clicks before they reach the API.
 */
export function aiGate({ signedIn, status, entitlement }: AiGateInput): AiGate {
  if (!signedIn) {
    return { locked: true, messageKey: 'ai.form.paywallSignedOut', showSignIn: true };
  }
  if (status === 'idle' || status === 'loading') {
    return { locked: true, messageKey: 'ai.form.checkingPlan', showSignIn: false };
  }
  if (status === 'error' || !entitlement) {
    return { locked: true, messageKey: 'ai.form.planCheckFailed', showSignIn: false };
  }
  if (entitlement.allowed) {
    return { locked: false, messageKey: null, showSignIn: false };
  }
  return {
    locked: true,
    messageKey:
      entitlement.reason === 'credits_exhausted'
        ? 'ai.errors.creditsExhausted'
        : 'ai.errors.planRequired',
    showSignIn: false,
  };
}
