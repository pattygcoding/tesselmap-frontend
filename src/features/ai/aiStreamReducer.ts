import type { CanonicalMapDocument } from '@/lib/contract/mapContract';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import type { AiCountryChecklistItem, MapStreamEvent } from './aiStreamClient';
import type { AiGenerationState } from './useAiGenerationStore';
import { AI_MODEL_LABEL } from './aiBranding';
import { isCountyBaseMap } from '@/geo/usCounties';
import { t, type MessageKey } from '@/i18n';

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
  const isUsHistory = editor.doc.baseMap === 'us_history';
  const isUsTerritories = isUsStates && editor.doc.display.showUsTerritories;
  const isUsHistoryTerritories = isUsHistory && editor.doc.display.showUsTerritories;
  const isCanada = editor.doc.baseMap === 'canada';
  const isBrazil = editor.doc.baseMap === 'brazil';
  const isArgentina = editor.doc.baseMap === 'argentina';
  const isChina = editor.doc.baseMap === 'china';
  const isAustralia = editor.doc.baseMap === 'australia';
  const isUk = editor.doc.baseMap === 'uk';
  const isMexico = editor.doc.baseMap === 'mexico';
  const isIndia = editor.doc.baseMap === 'india';
  const isRussia = editor.doc.baseMap === 'russia';
  const isItaly = editor.doc.baseMap === 'italy';
  const isJapan = editor.doc.baseMap === 'japan';
  const isSpain = editor.doc.baseMap === 'spain';
  const isFrance = editor.doc.baseMap === 'france';
  const isChile = editor.doc.baseMap === 'chile';
  const isBahamas = editor.doc.baseMap === 'bahamas';
  const isIndonesia = editor.doc.baseMap === 'indonesia';
  const isBangladesh = editor.doc.baseMap === 'bangladesh';
  const isEgypt = editor.doc.baseMap === 'egypt';
  const isColombia = editor.doc.baseMap === 'colombia';
  const isGermany = editor.doc.baseMap === 'germany';
  const isUkraine = editor.doc.baseMap === 'ukraine';
  const isPakistan = editor.doc.baseMap === 'pakistan';
  const isSouthKorea = editor.doc.baseMap === 'south_korea';
  const isNorthKorea = editor.doc.baseMap === 'north_korea';
  const isKyrgyzstan = editor.doc.baseMap === 'kyrgyzstan';
  const isTurkey = editor.doc.baseMap === 'turkey';
  const isNorway = editor.doc.baseMap === 'norway';
  const isSweden = editor.doc.baseMap === 'sweden';
  const isNetherlands = editor.doc.baseMap === 'netherlands';
  const isNewZealand = editor.doc.baseMap === 'new_zealand';
  const isPoland = editor.doc.baseMap === 'poland';
  const isSouthAfrica = editor.doc.baseMap === 'south_africa';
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
            : isUsHistory
              ? isUsHistoryTerritories
                ? 'ai.status.legendReadyUsTerritories'
                : 'ai.status.legendReadyUsHistory'
            : isUsStates
              ? isUsTerritories
                ? 'ai.status.legendReadyUsTerritories'
                : 'ai.status.legendReadyUs'
              : isCanada
                ? 'ai.status.legendReadyCanada'
                : isBrazil
                  ? 'ai.status.legendReadyBrazil'
                  : isArgentina
                    ? 'ai.status.legendReadyArgentina'
                    : isChina
                      ? 'ai.status.legendReadyChina'
                      : isAustralia
                        ? 'ai.status.legendReadyAustralia'
                        : isUk
                          ? 'ai.status.legendReadyUk'
                          : isMexico
                            ? 'ai.status.legendReadyMexico'
                            : isIndia
                              ? 'ai.status.legendReadyIndia'
                              : isRussia
                                ? 'ai.status.legendReadyRussia'
                                : isItaly
                                  ? 'ai.status.legendReadyItaly'
                                  : isJapan
                                    ? 'ai.status.legendReadyJapan'
                                    : isSpain
                                      ? 'ai.status.legendReadySpain'
                                    : isFrance
                                      ? 'ai.status.legendReadyFrance'
                                    : isChile
                                      ? 'ai.status.legendReadyChile'
                                    : isBahamas
                                      ? 'ai.status.legendReadyBahamas'
                                    : isIndonesia
                                      ? 'ai.status.legendReadyIndonesia'
                                    : isBangladesh
                                      ? 'ai.status.legendReadyBangladesh'
                                    : isEgypt
                                      ? 'ai.status.legendReadyEgypt'
                                    : isColombia
                                      ? 'ai.status.legendReadyColombia'
                                    : isGermany
                                      ? 'ai.status.legendReadyGermany'
                                    : isUkraine
                                      ? 'ai.status.legendReadyUkraine'
                                    : isPakistan
                                      ? 'ai.status.legendReadyPakistan'
                                    : isSouthKorea
                                      ? 'ai.status.legendReadySouthKorea'
                                    : isNorthKorea
                                      ? 'ai.status.legendReadyNorthKorea'
                                    : isKyrgyzstan
                                      ? 'ai.status.legendReadyKyrgyzstan'
                                    : isTurkey
                                      ? 'ai.status.legendReadyTurkey'
                                    : isNorway
                                      ? 'ai.status.legendReadyNorway'
                                    : isSweden
                                      ? 'ai.status.legendReadySweden'
                                    : isNetherlands
                                      ? 'ai.status.legendReadyNetherlands'
                                    : isNewZealand
                                      ? 'ai.status.legendReadyNewZealand'
                                    : isPoland
                                      ? 'ai.status.legendReadyPoland'
                                    : isSouthAfrica
                                      ? 'ai.status.legendReadySouthAfrica'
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
            : isUsHistory
              ? isUsHistoryTerritories
                ? 'ai.status.populatedUsTerritories'
                : 'ai.status.populatedUsHistory'
            : isUsStates
              ? isUsTerritories
                ? 'ai.status.populatedUsTerritories'
                : 'ai.status.populatedUs'
              : isCanada
                ? 'ai.status.populatedCanada'
                : isBrazil
                  ? 'ai.status.populatedBrazil'
                  : isArgentina
                    ? 'ai.status.populatedArgentina'
                    : isChina
                      ? 'ai.status.populatedChina'
                      : isAustralia
                        ? 'ai.status.populatedAustralia'
                        : isUk
                          ? 'ai.status.populatedUk'
                          : isMexico
                            ? 'ai.status.populatedMexico'
                            : isIndia
                              ? 'ai.status.populatedIndia'
                              : isRussia
                                ? 'ai.status.populatedRussia'
                                : isItaly
                                  ? 'ai.status.populatedItaly'
                                  : isJapan
                                    ? 'ai.status.populatedJapan'
                                    : isSpain
                                      ? 'ai.status.populatedSpain'
                                    : isFrance
                                      ? 'ai.status.populatedFrance'
                                    : isChile
                                      ? 'ai.status.populatedChile'
                                    : isBahamas
                                      ? 'ai.status.populatedBahamas'
                                    : isIndonesia
                                      ? 'ai.status.populatedIndonesia'
                                    : isBangladesh
                                      ? 'ai.status.populatedBangladesh'
                                    : isEgypt
                                      ? 'ai.status.populatedEgypt'
                                    : isColombia
                                      ? 'ai.status.populatedColombia'
                                    : isGermany
                                      ? 'ai.status.populatedGermany'
                                    : isUkraine
                                      ? 'ai.status.populatedUkraine'
                                    : isPakistan
                                      ? 'ai.status.populatedPakistan'
                                    : isSouthKorea
                                      ? 'ai.status.populatedSouthKorea'
                                    : isNorthKorea
                                      ? 'ai.status.populatedNorthKorea'
                                    : isKyrgyzstan
                                      ? 'ai.status.populatedKyrgyzstan'
                                    : isTurkey
                                      ? 'ai.status.populatedTurkey'
                                    : isNorway
                                      ? 'ai.status.populatedNorway'
                                    : isSweden
                                      ? 'ai.status.populatedSweden'
                                    : isNetherlands
                                      ? 'ai.status.populatedNetherlands'
                                    : isNewZealand
                                      ? 'ai.status.populatedNewZealand'
                                    : isPoland
                                      ? 'ai.status.populatedPoland'
                                    : isSouthAfrica
                                      ? 'ai.status.populatedSouthAfrica'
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
