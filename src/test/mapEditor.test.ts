import { beforeEach, describe, expect, it } from 'vitest';
import { MICROSTATES, MICROSTATE_MAP } from '../geo/microstates';
import { createDefaultMapDocument, normalizeHex } from '../features/editor/store/mapDefaults';
import { useMapEditorStore } from '../features/editor/store/useMapEditorStore';
import { composeExportSvg } from '../features/editor/export/composeExportSvg';
import type { WorldGeometryBundle } from '../geo/useWorldGeometry';

describe('TesselMap world editor store & microstates', () => {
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
      states: [],
      microstatePins: [{ iso3: 'MCO', name: 'Monaco', x: 5, y: 5, regionGroup: 'Europe' }],
      catalog: [],
      nameByIso3: new Map([
        ['FRA', 'France'],
        ['MCO', 'Monaco'],
      ]),
    };

    const svg = composeExportSvg({ doc, geometry: mockGeometry, includeWatermark: true });
    expect(svg).toContain('<svg');
    expect(svg).toContain('#2563EB');
    expect(svg).toContain('Category A');
    expect(svg).toContain('made with tesselmap.com');
  });

  it('exports US states instead of the United States polygon when states are enabled', () => {
    useMapEditorStore.getState().updateDisplay({ showUsStates: true });
    useMapEditorStore.getState().applyToolToRegion('CA');
    const doc = useMapEditorStore.getState().doc;

    const geometry: WorldGeometryBundle = {
      countries: [
        { iso3: 'USA', name: 'United States', d: 'M0,0L1,1Z', isMicrostate: false },
      ],
      states: [{ iso3: 'CA', name: 'California', d: 'M2,2L3,3Z', isMicrostate: false }],
      microstatePins: [],
      catalog: [],
      nameByIso3: new Map([
        ['USA', 'United States'],
        ['CA', 'California'],
      ]),
    };

    const svg = composeExportSvg({ doc, geometry, includeWatermark: false });
    expect(svg).toContain('<g id="us-states">');
    expect(svg).toContain('d="M2,2L3,3Z"');
    expect(svg).not.toContain('d="M0,0L1,1Z"');
  });
});
