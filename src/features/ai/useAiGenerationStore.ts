import { create } from 'zustand';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { getFirebaseAuth } from '@/lib/firebase';
import {
  fetchAiEntitlement,
  fetchAiStatus,
  streamAiMapGeneration,
  type AiBackendStatus,
  type AiCountryChecklistItem,
  type AiEntitlement,
  type CoverageScope,
} from './aiStreamClient';
import type { AiEntitlementStatus } from './aiGating';
import { applyAiStreamEvent } from './aiStreamReducer';
import { AI_MODEL_LABEL } from './aiBranding';
import type { BaseMapId } from '@/lib/contract/mapContract';
import {
  AI_REGION_LIMIT,
  isOverAiRegionLimit,
  regionTotalForScope,
  type SubdivisionFlags,
} from '@/lib/subdivisions';
import { europeRegionCount } from '@/geo/europe';
import { SOUTH_AMERICA_REGION_COUNT } from '@/geo/southAmerica';
import { NORTH_AMERICA_REGION_COUNT } from '@/geo/northAmerica';
import { CARIBBEAN_REGION_COUNT } from '@/geo/caribbean';
import { AFRICA_REGION_COUNT } from '@/geo/africa';
import { ASIA_REGION_COUNT } from '@/geo/asia';
import { MIDDLE_EAST_REGION_COUNT } from '@/geo/middleEast';
import { OCEANIA_REGION_COUNT } from '@/geo/oceania';
import { US_CANADA_REGION_COUNT } from '@/geo/usCanada';
import { CANADA_REGION_COUNT } from '@/geo/canada';
import { BRAZIL_REGION_COUNT } from '@/geo/brazil';
import { ARGENTINA_REGION_COUNT } from '@/geo/argentina';
import { CHINA_REGION_COUNT } from '@/geo/china';
import { AUSTRALIA_REGION_COUNT } from '@/geo/australia';
import { UK_REGION_COUNT } from '@/geo/uk';
import { MEXICO_REGION_COUNT } from '@/geo/mexico';
import { INDIA_REGION_COUNT } from '@/geo/india';
import { RUSSIA_REGION_COUNT } from '@/geo/russia';
import { ITALY_REGION_COUNT } from '@/geo/italy';
import { JAPAN_REGION_COUNT } from '@/geo/japan';
import { BAHAMAS_REGION_COUNT } from '@/geo/bahamas';
import { BANGLADESH_REGION_COUNT } from '@/geo/bangladesh';
import { COLOMBIA_REGION_COUNT } from '@/geo/colombia';
import { EGYPT_REGION_COUNT } from '@/geo/egypt';
import { GERMANY_REGION_COUNT } from '@/geo/germany';
import { KYRGYZSTAN_REGION_COUNT } from '@/geo/kyrgyzstan';
import { NORWAY_REGION_COUNT } from '@/geo/norway';
import { NETHERLANDS_REGION_COUNT } from '@/geo/netherlands';
import { NEW_ZEALAND_REGION_COUNT } from '@/geo/newZealand';
import { POLAND_REGION_COUNT } from '@/geo/poland';
import { SWEDEN_REGION_COUNT } from '@/geo/sweden';
import { TURKEY_REGION_COUNT } from '@/geo/turkey';
import { NORTH_KOREA_REGION_COUNT } from '@/geo/northKorea';
import { PAKISTAN_REGION_COUNT } from '@/geo/pakistan';
import { SOUTH_KOREA_REGION_COUNT } from '@/geo/southKorea';
import { UKRAINE_REGION_COUNT } from '@/geo/ukraine';
import { INDONESIA_REGION_COUNT } from '@/geo/indonesia';
import { CHILE_REGION_COUNT } from '@/geo/chile';
import { FRANCE_REGION_COUNT } from '@/geo/france';
import { SPAIN_REGION_COUNT } from '@/geo/spain';
import { SOUTH_AFRICA_REGION_COUNT } from '@/geo/southAfrica';
import { usRegionCount } from '@/geo/usTerritories';
import { DEFAULT_US_HISTORY_ERA, usHistoryRegionCount } from '@/geo/usHistory';
import { countyRegionCount, isCountyBaseMap } from '@/geo/usCounties';
import { t } from '@/i18n';

export type LoadingDisplayMode = 'realtime' | 'loading_screen';
export type AiPhase =
  | 'idle'
  | 'planning'
  | 'searching'
  | 'researching'
  | 'verifying'
  | 'done'
  | 'error';

export interface AiGenerationState {
  prompt: string;
  scope: CoverageScope;
  enableWebSearch: boolean;
  enableThinking: boolean;
  includeUsStates: boolean;
  includeCanadaProvinces: boolean;
  includeUkNations: boolean;
  includeAustraliaStates: boolean;
  displayMode: LoadingDisplayMode;
  backendStatus: AiBackendStatus | null;
  backendReachable: boolean;
  /** Paid-plan gate for the signed-in account; null while signed out or before the check. */
  entitlement: AiEntitlement | null;
  entitlementStatus: AiEntitlementStatus;
  isGenerating: boolean;
  phase: AiPhase;
  statusMessage: string;
  /** Neutral product label shown in the UI; provider/model naming stays in the backend. */
  modelLabel: string;
  completed: number;
  total: number;
  startedAt: number | null;
  durationMs: number | null;
  lastCountry: {
    iso3: string;
    name: string;
    categoryLabel: string;
    color: string;
    note: string | null;
  } | null;
  checklist: AiCountryChecklistItem[];
  checklistIndexByIso3: Record<string, number>;
  error: string | null;
  overlayDismissed: boolean;

  setPrompt: (prompt: string) => void;
  setScope: (scope: CoverageScope) => void;
  setEnableWebSearch: (enabled: boolean) => void;
  setEnableThinking: (enabled: boolean) => void;
  setIncludeUsStates: (enabled: boolean) => void;
  setIncludeCanadaProvinces: (enabled: boolean) => void;
  setIncludeUkNations: (enabled: boolean) => void;
  setIncludeAustraliaStates: (enabled: boolean) => void;
  setDisplayMode: (mode: LoadingDisplayMode) => void;
  dismissOverlay: () => void;
  refreshBackendStatus: () => Promise<void>;
  /** Refreshes the signed-in account's AI entitlement; clears it when signed out. */
  refreshEntitlement: () => Promise<void>;
  clearEntitlement: () => void;
  startGeneration: (overridePrompt?: string) => Promise<void>;
  cancelGeneration: () => void;
  /** Clears checklist/progress/error state after importing a map file. */
  resetGenerationState: () => void;
}

let activeAbortController: AbortController | null = null;

function subdivisionFlags(state: AiGenerationState): SubdivisionFlags {
  return {
    showUsStates: state.includeUsStates,
    showCanadaProvinces: state.includeCanadaProvinces,
    showUkNations: state.includeUkNations,
    showAustraliaStates: state.includeAustraliaStates,
  };
}

export const useAiGenerationStore = create<AiGenerationState>((set, get) => ({
  prompt: '',
  scope: 'countries',
  // Web research is a paid provider request (~7x the token cost of a whole map), so it is
  // opt-in per run; the region batches reuse whatever the plan stage found.
  enableWebSearch: false,
  enableThinking: true,
  includeUsStates: false,
  includeCanadaProvinces: false,
  includeUkNations: false,
  includeAustraliaStates: false,
  displayMode: 'realtime',
  backendStatus: null,
  backendReachable: true,
  entitlement: null,
  entitlementStatus: 'idle',
  isGenerating: false,
  phase: 'idle',
  statusMessage: '',
  modelLabel: AI_MODEL_LABEL,
  completed: 0,
  total: 197,
  startedAt: null,
  durationMs: null,
  lastCountry: null,
  checklist: [],
  checklistIndexByIso3: {},
  error: null,
  overlayDismissed: false,

  setPrompt: (prompt) => set({ prompt }),
  setScope: (scope) => set({ scope, total: regionTotalForScope(scope, subdivisionFlags(get())) }),
  setEnableWebSearch: (enableWebSearch) => set({ enableWebSearch }),
  setEnableThinking: (enableThinking) => set({ enableThinking }),
  setIncludeUsStates: (includeUsStates) => set({ includeUsStates }),
  setIncludeCanadaProvinces: (includeCanadaProvinces) => set({ includeCanadaProvinces }),
  setIncludeUkNations: (includeUkNations) => set({ includeUkNations }),
  setIncludeAustraliaStates: (includeAustraliaStates) => set({ includeAustraliaStates }),
  setDisplayMode: (displayMode) => set({ displayMode }),
  dismissOverlay: () => set({ overlayDismissed: true }),

  refreshBackendStatus: async () => {
    try {
      const status = await fetchAiStatus();
      set({
        backendStatus: status,
        backendReachable: true,
        // Provider/model naming stays server-side; the UI only shows the neutral label.
        modelLabel: AI_MODEL_LABEL,
      });
    } catch {
      set({ backendReachable: false });
    }
  },

  refreshEntitlement: async () => {
    const user = getFirebaseAuth()?.currentUser;
    if (!user) {
      set({ entitlement: null, entitlementStatus: 'idle' });
      return;
    }
    set({ entitlementStatus: 'loading' });
    try {
      const idToken = await user.getIdToken();
      const entitlement = await fetchAiEntitlement(idToken);
      set({ entitlement, entitlementStatus: 'ready' });
    } catch {
      set({ entitlementStatus: 'error' });
    }
  },

  clearEntitlement: () => set({ entitlement: null, entitlementStatus: 'idle' }),

  cancelGeneration: () => {
    activeAbortController?.abort();
    activeAbortController = null;
    useMapEditorStore.getState().endAiRun();
    set({ isGenerating: false, phase: 'idle', statusMessage: t('ai.store.cancelled') });
  },

  resetGenerationState: () => {
    activeAbortController?.abort();
    activeAbortController = null;
    set({
      isGenerating: false,
      phase: 'idle',
      statusMessage: '',
      completed: 0,
      total: 0,
      startedAt: null,
      durationMs: null,
      lastCountry: null,
      checklist: [],
      checklistIndexByIso3: {},
      error: null,
      overlayDismissed: true,
    });
  },

  startGeneration: async (overridePrompt) => {
    const state = get();
    const promptText = (overridePrompt ?? state.prompt).trim();
    if (promptText.length < 3) {
      set({ error: t('ai.store.promptTooShort'), phase: 'error' });
      return;
    }

    // AI generation is a paid-plan feature. Signed-out visitors are stopped here; a confirmed
    // denied entitlement stops before the canvas is cleared, so a blocked click changes nothing.
    const firebaseUser = getFirebaseAuth()?.currentUser;
    if (!firebaseUser) {
      set({ error: t('ai.form.paywallSignedOut'), phase: 'error' });
      return;
    }
    if (state.entitlementStatus === 'ready' && state.entitlement && !state.entitlement.allowed) {
      const message = t(
        state.entitlement.reason === 'credits_exhausted'
          ? 'ai.errors.creditsExhausted'
          : 'ai.errors.planRequired',
      );
      set({ error: message, statusMessage: message, phase: 'error' });
      return;
    }

    const editorDoc = useMapEditorStore.getState().doc;
    const baseMap: BaseMapId = editorDoc.baseMap;
    const flags = subdivisionFlags(state);
    // Europe reads the split directly from the map document, so the Style toggle and the AI
    // checkbox are the same state.
    const europeUkSplit = editorDoc.display.showUkNations;
    const regionTotal = isCountyBaseMap(baseMap)
      ? countyRegionCount(baseMap)
      : baseMap === 'us_history'
        ? usHistoryRegionCount(
            editorDoc.usHistoryEra ?? DEFAULT_US_HISTORY_ERA,
            editorDoc.display.showUsTerritories,
          )
      : baseMap === 'us_states'
        ? usRegionCount(editorDoc.display.showUsTerritories)
        : baseMap === 'us_canada'
          ? US_CANADA_REGION_COUNT
          : baseMap === 'canada'
            ? CANADA_REGION_COUNT
            : baseMap === 'brazil'
              ? BRAZIL_REGION_COUNT
              : baseMap === 'argentina'
                ? ARGENTINA_REGION_COUNT
                : baseMap === 'china'
                  ? CHINA_REGION_COUNT
                  : baseMap === 'australia'
                    ? AUSTRALIA_REGION_COUNT
                    : baseMap === 'uk'
                      ? UK_REGION_COUNT
                      : baseMap === 'mexico'
                        ? MEXICO_REGION_COUNT
                        : baseMap === 'india'
                          ? INDIA_REGION_COUNT
                          : baseMap === 'russia'
                            ? RUSSIA_REGION_COUNT
                            : baseMap === 'italy'
                              ? ITALY_REGION_COUNT
                              : baseMap === 'japan'
                                ? JAPAN_REGION_COUNT
                                : baseMap === 'spain'
                                  ? SPAIN_REGION_COUNT
                                : baseMap === 'france'
                                  ? FRANCE_REGION_COUNT
                                : baseMap === 'chile'
                                  ? CHILE_REGION_COUNT
                                : baseMap === 'bahamas'
                                  ? BAHAMAS_REGION_COUNT
                                : baseMap === 'indonesia'
                                  ? INDONESIA_REGION_COUNT
                                : baseMap === 'bangladesh'
                                  ? BANGLADESH_REGION_COUNT
                                : baseMap === 'egypt'
                                  ? EGYPT_REGION_COUNT
                                : baseMap === 'colombia'
                                  ? COLOMBIA_REGION_COUNT
                                : baseMap === 'germany'
                                  ? GERMANY_REGION_COUNT
                                : baseMap === 'ukraine'
                                  ? UKRAINE_REGION_COUNT
                                : baseMap === 'pakistan'
                                  ? PAKISTAN_REGION_COUNT
                                : baseMap === 'south_korea'
                                  ? SOUTH_KOREA_REGION_COUNT
                                : baseMap === 'north_korea'
                                  ? NORTH_KOREA_REGION_COUNT
                                : baseMap === 'kyrgyzstan'
                                  ? KYRGYZSTAN_REGION_COUNT
                                : baseMap === 'turkey'
                                  ? TURKEY_REGION_COUNT
                                : baseMap === 'norway'
                                  ? NORWAY_REGION_COUNT
                                : baseMap === 'sweden'
                                  ? SWEDEN_REGION_COUNT
                                : baseMap === 'netherlands'
                                  ? NETHERLANDS_REGION_COUNT
                                : baseMap === 'new_zealand'
                                  ? NEW_ZEALAND_REGION_COUNT
                                : baseMap === 'poland'
                                  ? POLAND_REGION_COUNT
                                : baseMap === 'south_africa'
                                  ? SOUTH_AFRICA_REGION_COUNT
            : baseMap === 'europe'
            ? europeRegionCount(europeUkSplit)
          : baseMap === 'south_america'
            ? SOUTH_AMERICA_REGION_COUNT
            : baseMap === 'north_america'
              ? NORTH_AMERICA_REGION_COUNT
              : baseMap === 'caribbean'
                ? CARIBBEAN_REGION_COUNT
                : baseMap === 'africa'
                  ? AFRICA_REGION_COUNT
                  : baseMap === 'asia'
                    ? ASIA_REGION_COUNT
                    : baseMap === 'middle_east'
                      ? MIDDLE_EAST_REGION_COUNT
                    : baseMap === 'oceania'
                      ? OCEANIA_REGION_COUNT
                      : regionTotalForScope(state.scope, flags);
    if (isOverAiRegionLimit(regionTotal)) {
      const message = t('ai.errors.tooManyRegions', {
        count: regionTotal,
        limit: AI_REGION_LIMIT,
      });
      set({ error: message, statusMessage: message, phase: 'error' });
      return;
    }

    activeAbortController?.abort();
    const controller = new AbortController();
    activeAbortController = controller;

    // The new run owns the canvas: blank it before the request so the previous map cannot linger
    // while the backend connects or researches. Undo still returns to this snapshot.
    const preRunSnapshot = editorDoc;
    const runFlags: Partial<SubdivisionFlags> | undefined =
      baseMap === 'world'
        ? flags
        : baseMap === 'europe'
          ? { showUkNations: europeUkSplit }
          : undefined;
    useMapEditorStore.getState().beginAiRun(runFlags);

    let receivedComplete = false;

    set({
      prompt: promptText,
      isGenerating: true,
      phase: 'planning',
      statusMessage: t('ai.store.connecting', { model: AI_MODEL_LABEL }),
      completed: 0,
      total: regionTotal,
      startedAt: Date.now(),
      durationMs: null,
      lastCountry: null,
      checklist: [],
      checklistIndexByIso3: {},
      error: null,
      overlayDismissed: false,
    });

    try {
      const idToken = await firebaseUser.getIdToken();
      await streamAiMapGeneration({
        prompt: promptText,
        idToken,
        baseMap,
        usHistoryEra:
          baseMap === 'us_history'
            ? (editorDoc.usHistoryEra ?? DEFAULT_US_HISTORY_ERA)
            : null,
        scope: baseMap === 'world' ? state.scope : 'countries',
        includeUsStates: baseMap === 'world' ? state.includeUsStates : false,
        includeUsTerritories:
          baseMap === 'us_states' || baseMap === 'us_history'
            ? editorDoc.display.showUsTerritories
            : false,
        includeCanadaProvinces: baseMap === 'world' ? state.includeCanadaProvinces : false,
        includeUkNations:
          baseMap === 'world'
            ? state.includeUkNations
            : baseMap === 'europe'
              ? europeUkSplit
              : false,
        includeAustraliaStates: baseMap === 'world' ? state.includeAustraliaStates : false,
        enableWebSearch: state.enableWebSearch,
        enableThinking: state.enableThinking,
        signal: controller.signal,
        onEvent: (ev) => {
          if (applyAiStreamEvent(ev, get, set, preRunSnapshot)) receivedComplete = true;
        },
      });
      if (!receivedComplete && !controller.signal.aborted && get().phase !== 'error') {
        useMapEditorStore.getState().endAiRun();
        set({
          isGenerating: false,
          phase: 'error',
          error: t('ai.store.streamEnded'),
        });
      }
    } catch (err: unknown) {
      if (controller.signal.aborted) return;
      useMapEditorStore.getState().endAiRun();
      const message = err instanceof Error ? err.message : t('ai.store.unreachable');
      set({ isGenerating: false, phase: 'error', error: message, statusMessage: message });
    } finally {
      if (activeAbortController === controller) activeAbortController = null;
    }
  },
}));
