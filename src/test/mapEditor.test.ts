import { beforeEach, describe, expect, it } from 'vitest';
import { MICROSTATES, MICROSTATE_MAP } from '@/geo/microstates';
import { createDefaultMapDocument, normalizeHex } from '@/features/editor/store/mapDefaults';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { composeExportSvg } from '@/features/editor/export/composeExportSvg';
import type { WorldGeometryBundle } from '@/geo/useWorldGeometry';

describe('TesselMapper world editor store & microstates', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useMapEditorStore.setState({
      doc: createDefaultMapDocument(),
      past: [],
      future: [],
      activeTool: 'paint',
      activeCategoryId: 'cat_1',
      selectedRegionId: null,
      hoveredRegionId: null,
      strokeSnapshot: null,
    });
  });

  it('includes sovereign microcountries including VAT, MCO, SGP, AND, LIE, SMR, TUV, GIB', () => {
    expect(MICROSTATES.length).toBeGreaterThanOrEqual(40);
    for (const code of ['VAT', 'MCO', 'SGP', 'AND', 'LIE', 'SMR', 'MLT', 'BHR', 'TUV', 'GIB']) {
      expect(MICROSTATE_MAP.has(code)).toBe(true);
    }
  });

  it('the grab tool leaves painting, selection, and undo history untouched', () => {
    const store = useMapEditorStore.getState();
    store.setActiveTool('grab');
    store.beginPaintStroke();
    store.applyToolToRegion('FRA');
    store.endPaintStroke();

    const state = useMapEditorStore.getState();
    expect(state.activeTool).toBe('grab');
    expect(state.doc.regions).toEqual({});
    expect(state.selectedRegionId).toBeNull();
    expect(state.past).toHaveLength(0);
    expect(state.strokeSnapshot).toBeNull();
  });

  it('paints countries and microstates, toggles off on second click, and supports undo/redo', () => {
    const store = useMapEditorStore.getState();
    store.applyToolToRegion('FRA');
    store.applyToolToRegion('MCO');
    expect(useMapEditorStore.getState().doc.regions.FRA?.categoryId).toBe('cat_1');
    expect(useMapEditorStore.getState().doc.regions.MCO?.categoryId).toBe('cat_1');

    // Second click toggles Monaco off
    useMapEditorStore.getState().applyToolToRegion('MCO');
    expect(useMapEditorStore.getState().doc.regions.MCO).toBeUndefined();

    // Undo brings Monaco back
    useMapEditorStore.getState().undo();
    expect(useMapEditorStore.getState().doc.regions.MCO?.categoryId).toBe('cat_1');

    // Redo removes Monaco again
    useMapEditorStore.getState().redo();
    expect(useMapEditorStore.getState().doc.regions.MCO).toBeUndefined();
  });

  it('coalesces drag-to-paint strokes into a single undo entry', () => {
    const s = useMapEditorStore.getState();
    s.beginPaintStroke();
    s.applyToolToRegion('USA');
    s.applyToolToRegion('CAN');
    s.applyToolToRegion('MEX');
    s.endPaintStroke();

    expect(Object.keys(useMapEditorStore.getState().doc.regions)).toHaveLength(3);
    expect(useMapEditorStore.getState().past).toHaveLength(1);

    useMapEditorStore.getState().undo();
    expect(Object.keys(useMapEditorStore.getState().doc.regions)).toHaveLength(0);
  });

  it('adds, renames, recolors, reorders, and deletes legend categories cleanly', () => {
    const id = useMapEditorStore.getState().addCategory('Prohibited', '#b91c1c');
    useMapEditorStore.getState().applyToolToRegion('RUS');
    expect(useMapEditorStore.getState().doc.regions.RUS?.categoryId).toBe(id);

    useMapEditorStore.getState().updateCategory(id, { label: 'Wartime Ban', color: '#abc' });
    const updated = useMapEditorStore.getState().doc.legend.find((c) => c.id === id);
    expect(updated?.label).toBe('Wartime Ban');
    expect(updated?.color).toBe('#AABBCC');

    // Deleting category removes assigned regions referencing it
    useMapEditorStore.getState().deleteCategory(id);
    expect(useMapEditorStore.getState().doc.regions.RUS).toBeUndefined();
  });

  it('normalizes hex colors safely', () => {
    expect(normalizeHex('#f0a')).toBe('#FF00AA');
    expect(normalizeHex('invalid', '#123456')).toBe('#123456');
  });

  it('composes a valid SVG export with countries, microstates, legend, and watermark', () => {
    useMapEditorStore.getState().applyToolToRegion('FRA');
    useMapEditorStore.getState().applyToolToRegion('MCO');
    const doc = useMapEditorStore.getState().doc;

    const mockGeometry: WorldGeometryBundle = {
      countries: [{ iso3: 'FRA', name: 'France', d: 'M0,0L10,0L10,10Z', isMicrostate: false }],
      subdivisions: [],
      territories: [],
      microstatePins: [{ iso3: 'MCO', name: 'Monaco', x: 5, y: 5, regionGroup: 'Europe' }],
      labelCandidates: [],
      catalog: [],
      nameByIso3: new Map([
        ['FRA', 'France'],
        ['MCO', 'Monaco'],
      ]),
    };

    const svg = composeExportSvg({ doc, geometry: mockGeometry, includeWatermark: true });
    expect(svg).toContain('<svg');
    expect(svg).toContain('#00853E');
    expect(svg).toContain('Category A');
    expect(svg).toContain('made with tesselmapper.com');
  });

  it('exports subdivisions instead of their parent country polygons', () => {
    useMapEditorStore.getState().updateDisplay({
      showUsStates: true,
      showCanadaProvinces: true,
    });
    useMapEditorStore.getState().applyToolToRegion('CA');
    useMapEditorStore.getState().applyToolToRegion('CA-ON');
    const doc = useMapEditorStore.getState().doc;

    const geometry: WorldGeometryBundle = {
      countries: [
        { iso3: 'USA', name: 'United States', d: 'M0,0L1,1Z', isMicrostate: false },
        { iso3: 'CAN', name: 'Canada', d: 'M1,0L2,1Z', isMicrostate: false },
        { iso3: 'FRA', name: 'France', d: 'M6,6L7,7Z', isMicrostate: false },
      ],
      subdivisions: [
        {
          iso3: 'CA',
          name: 'California',
          d: 'M2,2L3,3Z',
          isMicrostate: false,
          parentIso3: 'USA',
        },
        {
          iso3: 'CA-ON',
          name: 'Ontario',
          d: 'M4,4L5,5Z',
          isMicrostate: false,
          parentIso3: 'CAN',
        },
      ],
      territories: [],
      microstatePins: [],
      labelCandidates: [],
      catalog: [],
      nameByIso3: new Map([
        ['USA', 'United States'],
        ['CAN', 'Canada'],
        ['CA', 'California'],
        ['CA-ON', 'Ontario'],
      ]),
    };

    const svg = composeExportSvg({ doc, geometry, includeWatermark: false });
    expect(svg).toContain('<g id="subdivisions">');
    expect(svg).toContain('d="M2,2L3,3Z"');
    expect(svg).toContain('d="M4,4L5,5Z"');
    expect(svg).not.toContain('d="M0,0L1,1Z"');
    expect(svg).not.toContain('d="M1,0L2,1Z"');
    expect(svg).toContain('d="M6,6L7,7Z"');
  });

  it('exports territory insets with their frames and names', () => {
    const doc = useMapEditorStore.getState().doc;
    const geometry: WorldGeometryBundle = {
      countries: [{ iso3: 'CA', name: 'California', d: 'M0,0L1,1Z', isMicrostate: false }],
      subdivisions: [],
      territories: [
        {
          code: 'PR',
          name: 'Puerto Rico',
          d: 'M10,10L20,20Z',
          frame: { x: 20, y: 476, width: 222, height: 144 },
        },
      ],
      microstatePins: [],
      labelCandidates: [],
      catalog: [],
      nameByIso3: new Map([['PR', 'Puerto Rico']]),
    };

    const svg = composeExportSvg({ doc, geometry, includeWatermark: false });
    expect(svg).toContain('<g id="us-territories">');
    expect(svg).toContain('Puerto Rico');
    expect(svg).toContain('d="M10,10L20,20Z"');
    expect(svg).toContain('stroke-dasharray="4 4"');
  });

  it('uses a custom background color in exports', () => {
    useMapEditorStore.getState().updateDisplay({ backgroundColor: '#1B2A24' });
    const doc = useMapEditorStore.getState().doc;
    const geometry: WorldGeometryBundle = {
      countries: [],
      subdivisions: [],
      territories: [],
      microstatePins: [],
      labelCandidates: [],
      catalog: [],
      nameByIso3: new Map(),
    };

    const svg = composeExportSvg({ doc, geometry, includeWatermark: false });
    expect(svg).toContain('fill="#1B2A24"');
  });

  it('draws country names only when the display option is enabled', () => {
    const geometry: WorldGeometryBundle = {
      countries: [{ iso3: 'FRA', name: 'France', d: 'M0,0L10,0L10,10Z', isMicrostate: false }],
      subdivisions: [],
      territories: [],
      microstatePins: [],
      labelCandidates: [{ iso3: 'FRA', name: 'France', x: 5, y: 5, area: 500 }],
      catalog: [],
      nameByIso3: new Map([['FRA', 'France']]),
    };
    const baseDoc = useMapEditorStore.getState().doc;

    const withoutNames = composeExportSvg({ doc: baseDoc, geometry, includeWatermark: false });
    expect(withoutNames).not.toContain('id="country-labels"');
    expect(withoutNames).not.toContain('>France</text>');

    useMapEditorStore.getState().updateDisplay({ showCountryNames: true });
    const withNames = composeExportSvg({
      doc: useMapEditorStore.getState().doc,
      geometry,
      includeWatermark: false,
    });
    expect(withNames).toContain('<g id="country-labels">');
    expect(withNames).toContain('>France</text>');
    expect(withNames).toContain('paint-order="stroke"');
  });

  it('bulk-colors many regions with one undo step and preserves existing notes', () => {
    useMapEditorStore.getState().paintRegionWithCategory('FRA', 'cat_2');
    useMapEditorStore.getState().setRegionNote('FRA', 'Existing note');
    useMapEditorStore.getState().paintRegionWithCategory('ESP', 'cat_2');
    const historyBefore = useMapEditorStore.getState().past.length;

    useMapEditorStore.getState().paintRegionsWithCategory(['FRA', 'DEU', 'ITA'], 'cat_1');
    const after = useMapEditorStore.getState();
    expect(after.doc.regions.FRA).toEqual({ categoryId: 'cat_1', note: 'Existing note' });
    expect(after.doc.regions.DEU).toEqual({ categoryId: 'cat_1', note: null });
    expect(after.doc.regions.ITA).toEqual({ categoryId: 'cat_1', note: null });
    expect(after.doc.regions.ESP).toEqual({ categoryId: 'cat_2', note: null });
    expect(after.past).toHaveLength(historyBefore + 1);

    // Re-applying the same category is a no-op and does not create another undo entry.
    const historyAfterBulk = after.past.length;
    useMapEditorStore.getState().paintRegionsWithCategory(['FRA', 'DEU'], 'cat_1');
    expect(useMapEditorStore.getState().past).toHaveLength(historyAfterBulk);

    useMapEditorStore.getState().undo();
    const undone = useMapEditorStore.getState().doc;
    expect(undone.regions.FRA).toEqual({ categoryId: 'cat_2', note: 'Existing note' });
    expect(undone.regions.DEU).toBeUndefined();
    expect(undone.regions.ITA).toBeUndefined();
    expect(undone.regions.ESP).toEqual({ categoryId: 'cat_2', note: null });
  });
});
