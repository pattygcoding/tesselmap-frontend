import { create } from 'zustand';
import type {
  BaseMapId,
  CanonicalMapDocument,
  LegendCategory,
  LegendPosition,
  MapDisplaySettings,
  ProjectionId,
  UsHistoryEraId,
} from '@/lib/contract/mapContract';
import type { SubdivisionFlags } from '@/lib/subdivisions';
import {
  HISTORY_LIMIT,
  clearLegacyDraftStorage,
  createBlankMapDocument,
  createDefaultMapDocument,
  pushHistory,
} from './mapDefaults';
import {
  applyCategoryUpdate,
  createCategoryItem,
  removeCategoryAndRegions,
  reorderLegend,
} from './legendReducers';
import { isCountyBaseMap, isTerritoryBaseMap } from '@/geo/usCounties';

export type EditorTool = 'paint' | 'erase' | 'inspect' | 'grab';

export interface MapEditorState {
  doc: CanonicalMapDocument;
  past: CanonicalMapDocument[];
  future: CanonicalMapDocument[];
  activeTool: EditorTool;
  activeCategoryId: string | null;
  selectedRegionId: string | null;
  hoveredRegionId: string | null;
  strokeSnapshot: CanonicalMapDocument | null;
  /** Snapshot captured when an AI run blanks the canvas; prevents duplicate undo entries. */
  aiRunBaseline: CanonicalMapDocument | null;
  /** Base map of a document staged by a gallery import, adopted once on editor entry. */
  pendingImportBaseMap: BaseMapId | null;

  setActiveTool: (tool: EditorTool) => void;
  setActiveCategoryId: (categoryId: string | null) => void;
  setSelectedRegionId: (iso3: string | null) => void;
  setHoveredRegionId: (iso3: string | null) => void;
  beginPaintStroke: () => void;
  applyToolToRegion: (iso3: string) => void;
  endPaintStroke: () => void;
  paintRegionWithCategory: (iso3: string, categoryId: string | null) => void;
  /** Assigns one category to many regions in a single undo step, preserving existing notes. */
  paintRegionsWithCategory: (regionIds: readonly string[], categoryId: string) => void;
  setRegionNote: (iso3: string, note: string) => void;
  addCategory: (label?: string, color?: string) => string;
  updateCategory: (
    id: string,
    patch: Partial<Pick<LegendCategory, 'label' | 'color' | 'description'>>,
  ) => void;
  deleteCategory: (id: string) => void;
  moveCategory: (id: string, direction: -1 | 1) => void;
  setTitle: (title: string) => void;
  setSubtitle: (subtitle: string) => void;
  setCaveat: (caveat: string) => void;
  setProjection: (projection: ProjectionId) => void;
  /** US history map only: switch which era's states the map draws and generates. */
  setUsHistoryEra: (era: UsHistoryEraId) => void;
  updateDisplay: (patch: Partial<MapDisplaySettings>) => void;
  setLegendPosition: (position: LegendPosition) => void;
  undo: () => void;
  redo: () => void;
  clearAllRegions: () => void;
  loadDocument: (doc: CanonicalMapDocument) => void;
  /** Resets to a fresh default document for a map type; map edits stay in memory until saved. */
  loadMapDocument: (baseMap: BaseMapId) => void;
  /** Called when an editor opens: adopts a staged gallery import once, else resets the map. */
  startEditorSession: (baseMap: BaseMapId) => void;
  /** Replaces the current map with an imported file and clears undo history (in-editor). */
  importDocument: (doc: CanonicalMapDocument) => void;
  /** Stages an imported file from a gallery so the next editor visit adopts it once. */
  stageImportedDocument: (doc: CanonicalMapDocument) => void;
  /** Blanks the canvas before an AI run paints into it. Undo returns to the pre-run map. */
  beginAiRun: (flags?: Partial<SubdivisionFlags>) => void;
  /** Clears the run baseline after a failure or cancellation so normal edits resume history. */
  endAiRun: () => void;
  applyAiPlanLive: (plan: {
    title: string;
    subtitle: string | null;
    caveat: string | null;
    legend: LegendCategory[];
  }) => void;
  applyAiRegionLive: (iso3: string, categoryId: string, note: string | null) => void;
  finalizeAiDocument: (
    doc: CanonicalMapDocument,
    preRunSnapshot: CanonicalMapDocument | null,
  ) => void;
}

// Maps live only in memory: drop drafts saved by earlier builds and start from defaults.
clearLegacyDraftStorage();
const initialDoc = createDefaultMapDocument();

export const useMapEditorStore = create<MapEditorState>((set, get) => {
  const commitDoc = (
    nextDoc: CanonicalMapDocument,
    extra: Partial<MapEditorState> = {},
    recordHistory = true,
  ) => {
    const state = get();
    set({
      doc: nextDoc,
      ...(recordHistory ? { past: pushHistory(state.past, state.doc), future: [] } : {}),
      ...extra,
    });
  };

  return {
    doc: initialDoc,
    past: [],
    future: [],
    activeTool: 'paint',
    activeCategoryId: initialDoc.legend[0]?.id ?? null,
    selectedRegionId: null,
    hoveredRegionId: null,
    strokeSnapshot: null,
    aiRunBaseline: null,
    pendingImportBaseMap: null,

    setActiveTool: (tool) => set({ activeTool: tool }),
    setActiveCategoryId: (categoryId) =>
      set({ activeCategoryId: categoryId, activeTool: categoryId ? 'paint' : get().activeTool }),
    setSelectedRegionId: (iso3) => set({ selectedRegionId: iso3 }),
    setHoveredRegionId: (iso3) => set({ hoveredRegionId: iso3 }),

    beginPaintStroke: () => {
      const tool = get().activeTool;
      if (tool === 'paint' || tool === 'erase') set({ strokeSnapshot: get().doc });
    },

    applyToolToRegion: (iso3) => {
      const state = get();
      if (state.activeTool === 'grab') return;
      if (state.activeTool === 'inspect') {
        set({ selectedRegionId: iso3 });
        return;
      }
      const existing = state.doc.regions[iso3];
      const isDrag = state.strokeSnapshot !== null;

      if (state.activeTool === 'erase') {
        if (!existing) return;
        const nextRegions = { ...state.doc.regions };
        delete nextRegions[iso3];
        commitDoc({ ...state.doc, regions: nextRegions }, { selectedRegionId: iso3 }, !isDrag);
        return;
      }

      const targetCat = state.activeCategoryId ?? state.doc.legend[0]?.id ?? null;
      if (!targetCat) return;

      if (existing && existing.categoryId === targetCat) {
        if (isDrag) return;
        const nextRegions = { ...state.doc.regions };
        delete nextRegions[iso3];
        commitDoc({ ...state.doc, regions: nextRegions }, { selectedRegionId: iso3 }, true);
        return;
      }

      commitDoc(
        {
          ...state.doc,
          regions: {
            ...state.doc.regions,
            [iso3]: { categoryId: targetCat, note: existing?.note ?? null },
          },
        },
        { selectedRegionId: iso3 },
        !isDrag,
      );
    },

    endPaintStroke: () => {
      const { strokeSnapshot, doc, past } = get();
      if (!strokeSnapshot) return;
      set(
        strokeSnapshot !== doc
          ? { past: pushHistory(past, strokeSnapshot), future: [], strokeSnapshot: null }
          : { strokeSnapshot: null },
      );
    },

    paintRegionWithCategory: (iso3, categoryId) => {
      const state = get();
      const existing = state.doc.regions[iso3];
      const nextRegions = { ...state.doc.regions };
      if (!categoryId) {
        if (!existing) return;
        delete nextRegions[iso3];
      } else {
        nextRegions[iso3] = { categoryId, note: existing?.note ?? null };
      }
      commitDoc({ ...state.doc, regions: nextRegions }, { selectedRegionId: iso3 }, true);
    },

    paintRegionsWithCategory: (regionIds, categoryId) => {
      const state = get();
      if (!categoryId || regionIds.length === 0) return;
      if (!state.doc.legend.some((category) => category.id === categoryId)) return;

      const nextRegions = { ...state.doc.regions };
      let changed = false;
      for (const regionId of regionIds) {
        const existing = nextRegions[regionId];
        if (existing?.categoryId === categoryId) continue;
        nextRegions[regionId] = { categoryId, note: existing?.note ?? null };
        changed = true;
      }
      // Re-applying the same category is a no-op, so it must not create an undo entry.
      if (!changed) return;
      commitDoc({ ...state.doc, regions: nextRegions });
    },

    setRegionNote: (iso3, note) => {
      const state = get();
      const existing = state.doc.regions[iso3];
      const targetCat = existing?.categoryId ?? state.activeCategoryId ?? state.doc.legend[0]?.id;
      if (!targetCat) return;
      commitDoc({
        ...state.doc,
        regions: {
          ...state.doc.regions,
          [iso3]: { categoryId: targetCat, note: note.slice(0, 300) || null },
        },
      });
    },

    addCategory: (label, color) => {
      const state = get();
      const cat = createCategoryItem(state.doc.legend, label, color);
      commitDoc(
        { ...state.doc, legend: [...state.doc.legend, cat] },
        { activeCategoryId: cat.id, activeTool: 'paint' },
      );
      return cat.id;
    },

    updateCategory: (id, patch) => {
      const state = get();
      commitDoc({ ...state.doc, legend: applyCategoryUpdate(state.doc.legend, id, patch) });
    },

    deleteCategory: (id) => {
      const state = get();
      const nextDoc = removeCategoryAndRegions(state.doc, id);
      commitDoc(nextDoc, {
        activeCategoryId:
          state.activeCategoryId === id ? (nextDoc.legend[0]?.id ?? null) : state.activeCategoryId,
      });
    },

    moveCategory: (id, direction) => {
      const nextLegend = reorderLegend(get().doc.legend, id, direction);
      if (nextLegend) commitDoc({ ...get().doc, legend: nextLegend });
    },

    setTitle: (title) => commitDoc({ ...get().doc, title: title.slice(0, 120) }, {}, false),
    setSubtitle: (subtitle) =>
      commitDoc({ ...get().doc, subtitle: subtitle ? subtitle.slice(0, 200) : null }, {}, false),
    setCaveat: (caveat) =>
      commitDoc({ ...get().doc, caveat: caveat ? caveat.slice(0, 500) : null }, {}, false),
    setProjection: (projection) => commitDoc({ ...get().doc, projection }),
    setUsHistoryEra: (usHistoryEra) => commitDoc({ ...get().doc, usHistoryEra }),
    updateDisplay: (patch) =>
      commitDoc({ ...get().doc, display: { ...get().doc.display, ...patch } }, {}, false),
    setLegendPosition: (legendPosition) => get().updateDisplay({ legendPosition }),

    undo: () => {
      const { past, doc, future, activeCategoryId } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      set({
        doc: previous,
        past: past.slice(0, -1),
        future: [doc, ...future].slice(0, HISTORY_LIMIT),
        activeCategoryId: previous.legend.some((c) => c.id === activeCategoryId)
          ? activeCategoryId
          : (previous.legend[0]?.id ?? null),
      });
    },

    redo: () => {
      const { past, doc, future, activeCategoryId } = get();
      if (future.length === 0) return;
      const next = future[0];
      set({
        doc: next,
        past: pushHistory(past, doc),
        future: future.slice(1),
        activeCategoryId: next.legend.some((c) => c.id === activeCategoryId)
          ? activeCategoryId
          : (next.legend[0]?.id ?? null),
      });
    },

    clearAllRegions: () => {
      if (Object.keys(get().doc.regions).length > 0) commitDoc({ ...get().doc, regions: {} });
    },

    loadDocument: (doc) =>
      commitDoc(doc, { activeCategoryId: doc.legend[0]?.id ?? null, selectedRegionId: null }),

    loadMapDocument: (baseMap) => {
      const fresh = createDefaultMapDocument(baseMap);
      set({
        doc: fresh,
        pendingImportBaseMap: null,
        past: [],
        future: [],
        activeTool: 'paint',
        activeCategoryId: fresh.legend[0]?.id ?? null,
        selectedRegionId: null,
        hoveredRegionId: null,
        strokeSnapshot: null,
        aiRunBaseline: null,
      });
    },

    startEditorSession: (baseMap) => {
      const state = get();
      if (state.pendingImportBaseMap === baseMap && state.doc.baseMap === baseMap) {
        // Adopt the document staged by a gallery import; it is now the active map.
        set({
          pendingImportBaseMap: null,
          past: [],
          future: [],
          activeTool: 'paint',
          activeCategoryId: state.doc.legend[0]?.id ?? null,
          selectedRegionId: null,
          hoveredRegionId: null,
          strokeSnapshot: null,
          aiRunBaseline: null,
        });
        return;
      }
      state.loadMapDocument(baseMap);
    },

    importDocument: (doc) => {
      set({
        doc,
        pendingImportBaseMap: null,
        past: [],
        future: [],
        activeTool: 'paint',
        activeCategoryId: doc.legend[0]?.id ?? null,
        selectedRegionId: null,
        hoveredRegionId: null,
        strokeSnapshot: null,
        aiRunBaseline: null,
      });
    },

    stageImportedDocument: (doc) => {
      set({
        doc,
        pendingImportBaseMap: doc.baseMap,
        past: [],
        future: [],
        activeTool: 'paint',
        activeCategoryId: doc.legend[0]?.id ?? null,
        selectedRegionId: null,
        hoveredRegionId: null,
        strokeSnapshot: null,
        aiRunBaseline: null,
      });
    },

    beginAiRun: (flags) => {
      const state = get();
      const blank = createBlankMapDocument(state.doc, flags);
      set({
        doc: blank,
        // First run records the pre-run map once; a restarted run keeps the original baseline.
        past: state.aiRunBaseline ? state.past : pushHistory(state.past, state.doc),
        future: [],
        activeCategoryId: null,
        selectedRegionId: null,
        hoveredRegionId: null,
        strokeSnapshot: null,
        aiRunBaseline: state.aiRunBaseline ?? state.doc,
      });
    },

    endAiRun: () => {
      if (get().aiRunBaseline) set({ aiRunBaseline: null });
    },

    applyAiPlanLive: (plan) => {
      const state = get();
      const nextDoc: CanonicalMapDocument = {
        ...state.doc,
        title: plan.title,
        subtitle: plan.subtitle,
        caveat: plan.caveat,
        display: {
          ...state.doc.display,
          showTitle: true,
          showSubtitle: Boolean(plan.subtitle),
          showLegend: true,
          showCaveat: Boolean(plan.caveat),
        },
        legend: plan.legend,
        regions: {},
      };
      set({
        doc: nextDoc,
        activeCategoryId: plan.legend[0]?.id ?? null,
        selectedRegionId: null,
      });
    },

    applyAiRegionLive: (iso3, categoryId, note) => {
      const state = get();
      set({
        doc: {
          ...state.doc,
          regions: {
            ...state.doc.regions,
            [iso3]: { categoryId, note },
          },
        },
      });
    },

    finalizeAiDocument: (finalDoc, preRunSnapshot) => {
      const state = get();
      const mergedDoc: CanonicalMapDocument = {
        ...finalDoc,
        // The era is frontend state; the backend never echoes it back in the document.
        usHistoryEra: state.doc.usHistoryEra ?? null,
        projection: isTerritoryBaseMap(finalDoc.baseMap)
          ? 'mercator'
          : finalDoc.baseMap === 'us_states' ||
              finalDoc.baseMap === 'us_history' ||
              isCountyBaseMap(finalDoc.baseMap)
            ? 'albersUsa'
            : state.doc.projection,
        display: {
          ...state.doc.display,
          showTitle: true,
          showSubtitle: Boolean(finalDoc.subtitle),
          showLegend: true,
          showCaveat: Boolean(finalDoc.caveat),
        },
      };
      // When a run blanked the canvas, the pre-run map is already on the undo stack.
      const historyRecorded = state.aiRunBaseline !== null;
      set({
        doc: mergedDoc,
        past: historyRecorded
          ? state.past
          : preRunSnapshot
            ? pushHistory(state.past, preRunSnapshot)
            : state.past,
        future: [],
        activeCategoryId: mergedDoc.legend[0]?.id ?? null,
        aiRunBaseline: null,
      });
    },
  };
});
