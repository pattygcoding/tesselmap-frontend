import { beforeEach, describe, expect, it } from 'vitest';
import {
  createBlankMapDocument,
  createDefaultMapDocument,
  loadSavedDocument,
} from '../features/editor/store/mapDefaults';
import { useMapEditorStore } from '../features/editor/store/useMapEditorStore';

describe('map types and per-map drafts', () => {
  beforeEach(() => {
    window.localStorage.clear();
    const doc = createDefaultMapDocument();
    useMapEditorStore.setState({
      doc,
      past: [],
      future: [],
      activeTool: 'paint',
      activeCategoryId: doc.legend[0]?.id ?? null,
      selectedRegionId: null,
      hoveredRegionId: null,
      strokeSnapshot: null,
      aiRunBaseline: null,
    });
  });

  it('creates a US-only default document with correct defaults', () => {
    const doc = createDefaultMapDocument('us_states');

    expect(doc.baseMap).toBe('us_states');
    expect(doc.projection).toBe('albersUsa');
    expect(doc.title).toBe('Untitled US Map');
    expect(doc.subtitle).toBe('Click any state to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.legend).toHaveLength(3);
  });

  it('keeps the base map when the canvas is blanked for an AI run', () => {
    const us = createDefaultMapDocument('us_states');
    const blank = createBlankMapDocument(us, { showUsStates: true });

    expect(blank.baseMap).toBe('us_states');
    expect(blank.regions).toEqual({});
    expect(blank.legend).toEqual([]);
    expect(blank.display.showMicrostates).toBe(false);
  });

  it('switches between independent world and 50-state drafts', () => {
    useMapEditorStore.getState().paintRegionWithCategory('FRA', 'cat_1');
    expect(loadSavedDocument('world').regions.FRA).toBeTruthy();

    useMapEditorStore.getState().loadMapDocument('us_states');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('us_states');
    useMapEditorStore.getState().paintRegionWithCategory('CA', 'cat_2');

    // Each map type has its own draft; neither overwrites the other.
    expect(loadSavedDocument('us_states').regions.CA).toBeTruthy();
    expect(loadSavedDocument('world').regions.FRA).toBeTruthy();
    expect(loadSavedDocument('world').regions.CA).toBeUndefined();
    expect(loadSavedDocument('us_states').regions.FRA).toBeUndefined();

    useMapEditorStore.getState().loadMapDocument('world');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('world');
    expect(useMapEditorStore.getState().doc.regions.FRA).toBeTruthy();
    expect(useMapEditorStore.getState().doc.regions.CA).toBeUndefined();
  });

  it('does not load a draft saved for a different base map', () => {
    window.localStorage.setItem(
      'tesselmap:us-states-draft:v1',
      JSON.stringify({ ...createDefaultMapDocument('world'), baseMap: 'world' }),
    );

    expect(loadSavedDocument('us_states').baseMap).toBe('us_states');
    expect(loadSavedDocument('us_states').regions).toEqual({});
  });
});