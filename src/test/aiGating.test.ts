import { describe, expect, it } from 'vitest';
import { aiGate } from '../features/ai/aiGating';
import type { AiEntitlement } from '../features/ai/aiStreamClient';

function entitlement(overrides: Partial<AiEntitlement> = {}): AiEntitlement {
  return {
    allowed: false,
    tier: 'free',
    planId: 'free',
    creditsBalance: 0,
    unlimitedAi: false,
    reason: 'plan_required',
    ...overrides,
  };
}

describe('AI paid-plan gate', () => {
  it('blocks signed-out visitors and offers sign-in', () => {
    expect(
      aiGate({ signedIn: false, status: 'idle', entitlement: null }),
    ).toEqual({ locked: true, messageKey: 'ai.form.paywallSignedOut', showSignIn: true });
  });

  it('blocks while the plan check is loading, with a status message and no sign-in action', () => {
    expect(aiGate({ signedIn: true, status: 'loading', entitlement: null })).toEqual({
      locked: true,
      messageKey: 'ai.form.checkingPlan',
      showSignIn: false,
    });
    expect(aiGate({ signedIn: true, status: 'idle', entitlement: null })).toMatchObject({
      locked: true,
      messageKey: 'ai.form.checkingPlan',
    });
  });

  it('blocks with a retry message when the plan check failed', () => {
    expect(
      aiGate({ signedIn: true, status: 'error', entitlement: entitlement() }),
    ).toMatchObject({ locked: true, messageKey: 'ai.form.planCheckFailed', showSignIn: false });
  });

  it('blocks a free account with the plan-required message', () => {
    expect(
      aiGate({ signedIn: true, status: 'ready', entitlement: entitlement() }),
    ).toMatchObject({ locked: true, messageKey: 'ai.errors.planRequired', showSignIn: false });
  });

  it('blocks a paid account with no credits and names the credits message', () => {
    expect(
      aiGate({
        signedIn: true,
        status: 'ready',
        entitlement: entitlement({
          tier: 'pro',
          planId: 'pro_monthly',
          reason: 'credits_exhausted',
        }),
      }),
    ).toMatchObject({ locked: true, messageKey: 'ai.errors.creditsExhausted' });
  });

  it('unlocks a paid account with credits and an unlimited admin account', () => {
    expect(
      aiGate({
        signedIn: true,
        status: 'ready',
        entitlement: entitlement({ allowed: true, reason: null, tier: 'pro', planId: 'pro_monthly' }),
      }),
    ).toEqual({ locked: false, messageKey: null, showSignIn: false });

    expect(
      aiGate({
        signedIn: true,
        status: 'ready',
        entitlement: entitlement({
          allowed: true,
          reason: null,
          tier: 'admin',
          planId: 'admin',
          unlimitedAi: true,
        }),
      }),
    ).toEqual({ locked: false, messageKey: null, showSignIn: false });
  });
});
