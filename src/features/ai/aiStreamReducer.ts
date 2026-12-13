import type { CanonicalMapDocument } from '../../lib/contract/mapContract';
import { useMapEditorStore } from '../editor/store/useMapEditorStore';
import type { AiCountryChecklistItem, MapStreamEvent } from './aiStreamClient';
import type { AiGenerationState } from './useAiGenerationStore';
import { AI_MODEL_LABEL } from './aiBranding';
import { isCountyBaseMap } from '../../geo/usCounties';
import { t, type MessageKey } from '../../i18n';

type StateSetter = (
  partial:
    | Partial<AiGenerationState>
    | ((prev: AiGenerationState) => Partial<AiGenerationState>),
) => void;

/** Resolves server-provided message keys against en.json, falling back to the raw text. */
function resolveBackendMessage(event: {
  message: string;
  messageKey?: string;
  messageParams?: Record<string, string | number>;
}): string {
  return event.messageKey
    ? t(event.messageKey as MessageKey, event.messageParams)
    : event.message;
}

export function applyAiStreamEvent(
  event: MapStreamEvent,
  get: () => AiGenerationState,
  set: StateSetter,
  preRunSnapshot: CanonicalMapDocument,
): boolean {
  const mode = get().displayMode;
  const editor = useMapEditorStore.getState();
  const isUsStates = editor.doc.baseMap === 'us_states';
  const isUsTerritories = isUsStates && editor.doc.display.showUsTerritories;
  const isEurope = editor.doc.baseMap === 'europe';
  const isCountyMap = isCountyBaseMap(editor.doc.baseMap);

  switch (event.type) {
    case 'init': {
      // The canvas was already blanked when the run started; this keeps cached replays and any
      // other entry point to the stream on the same contract. Baseline reuse makes it a no-op
      // for undo history.
      editor.beginAiRun();
      const idxMap: Record<string, number> = {};
      const list: AiCountryChecklistItem[] = event.countries.map((c, idx) => {
        idxMap[c.iso3] = idx;
        return { ...c, status: 'pending' };
      });
      set({
        // The wire payload carries the upstream model id, but the UI never surfaces it.
        modelLabel: AI_MODEL_LABEL,
        total: event.total,
        completed: 0,
        checklist: list,
        checklistIndexByIso3: idxMap,
      });
      return false;
    }

    case 'status':
      set({
        phase: event.phase,
        statusMessage: resolveBackendMessage(event),
        completed: event.completed,
        total: event.total,
      });
      return false;

    case 'plan':
      if (mode === 'realtime') editor.applyAiPlanLive(event.plan);
      set({
        phase: 'researching',
        statusMessage: t(
          isCountyMap
            ? 'ai.status.legendReadyCounties'
            : isUsStates
              ? isUsTerritories
                ? 'ai.status.legendReadyUsTerritories'
                : 'ai.status.legendReadyUs'
              : isEurope
                ? 'ai.status.legendReadyEurope'
                : 'ai.status.legendReady',
          { count: event.plan.legend.length },
        ),
      });
      return false;

    case 'country':
      if (mode === 'realtime') {
        editor.applyAiRegionLive(event.iso3, event.categoryId, event.note);
      }
      set((prev) => {
        const idx = prev.checklistIndexByIso3[event.iso3];
        const nextList = prev.checklist.slice();
        if (idx !== undefined && nextList[idx]) {
          nextList[idx] = {
            ...nextList[idx],
            status: 'done',
            categoryId: event.categoryId,
            categoryLabel: event.categoryLabel,
            color: event.color,
            note: event.note,
          };
        }
        return {
          completed: event.completed,
          total: event.total,
          lastCountry: {
            iso3: event.iso3,
            name: event.name,
            categoryLabel: event.categoryLabel,
            color: event.color,
            note: event.note,
          },
          checklist: nextList,
        };
      });
      return false;

    case 'complete':
      editor.finalizeAiDocument(event.document, preRunSnapshot);
      set({
        isGenerating: false,
        phase: 'done',
        completed: event.completed,
        total: event.total,
        durationMs: event.durationMs,
        statusMessage: t(
          isCountyMap
            ? 'ai.status.populatedCounties'
            : isUsStates
              ? isUsTerritories
                ? 'ai.status.populatedUsTerritories'
                : 'ai.status.populatedUs'
              : isEurope
                ? 'ai.status.populatedEurope'
                : 'ai.status.populated',
          {
            completed: event.completed,
            total: event.total,
            model: AI_MODEL_LABEL,
          },
        ),
      });
      return true;

    case 'error': {
      const message = resolveBackendMessage(event);
      editor.endAiRun();
      set({
        isGenerating: false,
        phase: 'error',
        error: message,
        statusMessage: message,
      });
      return false;
    }
  }
}
