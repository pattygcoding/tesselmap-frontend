import { create } from 'zustand';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import {
  fetchAiStatus,
  streamAiMapGeneration,
  type AiBackendStatus,
  type AiCountryChecklistItem,
  type CoverageScope,
} from './aiStreamClient';
import { applyAiStreamEvent } from './aiStreamReducer';
import { AI_MODEL_LABEL } from './aiBranding';
import { t } from '../../i18n';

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
  displayMode: LoadingDisplayMode;
  backendStatus: AiBackendStatus | null;
  backendReachable: boolean;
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
  setDisplayMode: (mode: LoadingDisplayMode) => void;
  dismissOverlay: () => void;
  refreshBackendStatus: () => Promise<void>;
  startGeneration: (overridePrompt?: string) => Promise<void>;
  cancelGeneration: () => void;
}

let activeAbortController: AbortController | null = null;

export const useAiGenerationStore = create<AiGenerationState>((set, get) => ({
  prompt: t('ai.form.examples.alcohol'),
  scope: 'countries',
  enableWebSearch: true,
  enableThinking: true,
  includeUsStates: false,
  displayMode: 'realtime',
  backendStatus: null,
  backendReachable: true,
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
  setScope: (scope) => set({ scope, total: scope === 'all_regions' ? 231 : 197 }),
  setEnableWebSearch: (enableWebSearch) => set({ enableWebSearch }),
  setEnableThinking: (enableThinking) => set({ enableThinking }),
  setIncludeUsStates: (includeUsStates) => set({ includeUsStates }),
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

  cancelGeneration: () => {
    activeAbortController?.abort();
    activeAbortController = null;
    useMapEditorStore.getState().endAiRun();
    set({ isGenerating: false, phase: 'idle', statusMessage: t('ai.store.cancelled') });
  },

  startGeneration: async (overridePrompt) => {
    const state = get();
    const promptText = (overridePrompt ?? state.prompt).trim();
    if (promptText.length < 3) {
      set({ error: t('ai.store.promptTooShort'), phase: 'error' });
      return;
    }

    activeAbortController?.abort();
    const controller = new AbortController();
    activeAbortController = controller;

    // The new run owns the canvas: blank it before the request so the previous map cannot linger
    // while the backend connects or researches. Undo still returns to this snapshot.
    const preRunSnapshot = useMapEditorStore.getState().doc;
    useMapEditorStore.getState().beginAiRun(state.includeUsStates);

    let receivedComplete = false;

    set({
      prompt: promptText,
      isGenerating: true,
      phase: 'planning',
      statusMessage: t('ai.store.connecting', { model: AI_MODEL_LABEL }),
      completed: 0,
      total: state.scope === 'all_regions' ? 231 : 197,
      startedAt: Date.now(),
      durationMs: null,
      lastCountry: null,
      checklist: [],
      checklistIndexByIso3: {},
      error: null,
      overlayDismissed: false,
    });

    try {
      await streamAiMapGeneration({
        prompt: promptText,
        scope: state.scope,
        includeUsStates: state.includeUsStates,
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
