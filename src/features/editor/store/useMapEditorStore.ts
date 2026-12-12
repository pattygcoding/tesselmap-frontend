import { create } from 'zustand';
import type {
  CanonicalMapDocument,
  LegendCategory,
  LegendPosition,
  MapDisplaySettings,
  ProjectionId,
} from '../../../lib/contract/mapContract';
import {
  HISTORY_LIMIT,
  createDefaultMapDocument,
  loadSavedDocument,
  persistDocument,
  pushHistory,
} from './mapDefaults';
import {
  applyCategoryUpdate,
  createCategoryItem,
  removeCategoryAndRegions,
  reorderLegend,
} from './legendReducers';

export type EditorTool = 'paint' | 'erase' | 'inspect';

export interface MapEditorState {
  doc: CanonicalMapDocument;
  past: CanonicalMapDocument[];
  future: CanonicalMapDocument[];
  activeTool: EditorTool;
  activeCategoryId: string | null;
  selectedRegionId: string | null;
  hoveredRegionId: string | null;
  strokeSnapshot: CanonicalMapDocument | null;

  setActiveTool: (tool: EditorTool) => void;
  setActiveCategoryId: (categoryId: string | null) => void;
  setSelectedRegionId: (iso3: string | null) => void;
  setHoveredRegionId: (iso3: string | null) => void;
  beginPaintStroke: () => void;
  applyToolToRegion: (iso3: string) => void;
  endPaintStroke: () => void;
  paintRegionWithCategory: (iso3: string, categoryId: string | null) => void;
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
  updateDisplay: (patch: Partial<MapDisplaySettings>) => void;
  setLegendPosition: (position: LegendPosition) => void;
  undo: () => void;
  redo: () => void;
  clearAllRegions: () => void;
  resetMap: () => void;
  loadDocument: (doc: CanonicalMapDocument) => void;
}

const initialDoc = loadSavedDocument();

export const useMapEditorStore = create<MapEditorState>((set, get) => {
  const commitDoc = (
    nextDoc: CanonicalMapDocument,
    extra: Partial<MapEditorState> = {},
    recordHistory = true,
  ) => {
    persistDocument(nextDoc);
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

    setActiveTool: (tool) => set({ activeTool: tool }),
    setActiveCategoryId: (categoryId) =>
      set({ activeCategoryId: categoryId, activeTool: categoryId ? 'paint' : get().activeTool }),
    setSelectedRegionId: (iso3) => set({ selectedRegionId: iso3 }),
    setHoveredRegionId: (iso3) => set({ hoveredRegionId: iso3 }),

    beginPaintStroke: () => {
      if (get().activeTool !== 'inspect') set({ strokeSnapshot: get().doc });
    },

    applyToolToRegion: (iso3) => {
      const state = get();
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
    updateDisplay: (patch) =>
      commitDoc({ ...get().doc, display: { ...get().doc.display, ...patch } }, {}, false),
    setLegendPosition: (legendPosition) => get().updateDisplay({ legendPosition }),

    undo: () => {
      const { past, doc, future, activeCategoryId } = get();
      if (past.length === 0) return;
      const previous = past[past.length - 1];
      persistDocument(previous);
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
      persistDocument(next);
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

    resetMap: () => {
      const fresh = createDefaultMapDocument();
      commitDoc(fresh, { activeCategoryId: fresh.legend[0]?.id ?? null, selectedRegionId: null });
    },

    loadDocument: (doc) =>
      commitDoc(doc, { activeCategoryId: doc.legend[0]?.id ?? null, selectedRegionId: null }),
  };
});
