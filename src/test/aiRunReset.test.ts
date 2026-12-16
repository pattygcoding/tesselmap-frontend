import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CanonicalMapDocument } from '../lib/contract/mapContract';
import { createDefaultMapDocument } from '../features/editor/store/mapDefaults';
import { useMapEditorStore } from '../features/editor/store/useMapEditorStore';
import { useAiGenerationStore } from '../features/ai/useAiGenerationStore';
import { applyAiStreamEvent } from '../features/ai/aiStreamReducer';
import { NO_SUBDIVISIONS, regionTotalForScope } from '../lib/subdivisions';

// AI generation is a paid-plan feature; these tests cover the canvas reset, so the store needs a
// signed-in Firebase user whose token request resolves. The stream then fails in the test
// environment, which is the failure path the reset behaviour is asserted against.
vi.mock('../lib/firebase', () => ({
  getFirebaseAuth: () => ({
    currentUser: { getIdToken: async () => 'test-id-token' },
  }),
}));

function paintedDocument() {
  const doc = createDefaultMapDocument();
  return {
    ...doc,
    title: 'Existing map',
    caveat: 'Old caveat',
    regions: {
      AFG: { categoryId: doc.legend[0].id, note: 'old note' },
      ALB: { categoryId: doc.legend[1].id, note: null },
    },
  };
}

function resetEditor(doc: CanonicalMapDocument = paintedDocument()) {
  useMapEditorStore.setState({
    doc,
    past: [],
    future: [],
    activeTool: 'paint',
    activeCategoryId: doc.legend[0]?.id ?? null,
    selectedRegionId: 'AFG',
    hoveredRegionId: null,
    strokeSnapshot: null,
    aiRunBaseline: null,
  });
}

describe('AI run blank-canvas reset', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetEditor();
  });

  it('blanks labels, legend, and regions while keeping projection and display preferences', () => {
    const baseline = useMapEditorStore.getState().doc;
    useMapEditorStore.getState().beginAiRun();
    const blank = useMapEditorStore.getState().doc;

    expect(blank.regions).toEqual({});
    expect(blank.legend).toHaveLength(0);
    expect(blank.title).toBe('');
    expect(blank.subtitle).toBeNull();
    expect(blank.caveat).toBeNull();
    expect(blank.projection).toBe(baseline.projection);
    expect(blank.display.backgroundColor).toBe(baseline.display.backgroundColor);
    expect(blank.display.legendPosition).toBe(baseline.display.legendPosition);
    expect(blank.display.showCountryNames).toBe(baseline.display.showCountryNames);
    expect(blank.display.showSubtitle).toBe(false);
    expect(blank.display.showCaveat).toBe(false);
    expect(useMapEditorStore.getState().past).toHaveLength(1);
    expect(useMapEditorStore.getState().selectedRegionId).toBeNull();
  });

  it('blanks the canvas as soon as Generate is pressed, before the stream responds', async () => {
    const pending = useAiGenerationStore.getState().startGeneration('Map driving side by country');

    const doc = useMapEditorStore.getState().doc;
    expect(doc.title).toBe('');
    expect(doc.regions).toEqual({});
    expect(doc.legend).toHaveLength(0);
    expect(useMapEditorStore.getState().past).toHaveLength(1);

    // The request fails in the test environment; the blank canvas and its undo entry remain.
    await pending;
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
    useMapEditorStore.getState().undo();
    expect(useMapEditorStore.getState().doc.title).toBe('Existing map');
    expect(Object.keys(useMapEditorStore.getState().doc.regions)).toHaveLength(2);
  });

  it('carries subdivision flags through the blank canvas and the generated document', () => {
    useMapEditorStore.getState().beginAiRun({ showUsStates: true, showCanadaProvinces: true });
    expect(useMapEditorStore.getState().doc.display.showUsStates).toBe(true);
    expect(useMapEditorStore.getState().doc.display.showCanadaProvinces).toBe(true);
    expect(useMapEditorStore.getState().doc.display.showUkNations).toBe(false);

    // A restarted run without an explicit option keeps the current mode.
    useMapEditorStore.getState().beginAiRun();
    expect(useMapEditorStore.getState().doc.display.showUsStates).toBe(true);
    expect(useMapEditorStore.getState().doc.display.showCanadaProvinces).toBe(true);

    const generated = {
      ...createDefaultMapDocument(),
      title: 'States map',
      regions: { CA: { categoryId: 'cat_1', note: null } },
    };
    useMapEditorStore.getState().finalizeAiDocument(generated, null);
    expect(useMapEditorStore.getState().doc.display.showUsStates).toBe(true);
    expect(useMapEditorStore.getState().doc.display.showCanadaProvinces).toBe(true);
  });

  it('carries all four break-up flags and estimates the region total before init', () => {
    const all = {
      showUsStates: true,
      showCanadaProvinces: true,
      showUkNations: true,
      showAustraliaStates: true,
    };
    useMapEditorStore.getState().beginAiRun(all);
    expect(useMapEditorStore.getState().doc.display).toMatchObject(all);

    expect(regionTotalForScope('countries', NO_SUBDIVISIONS)).toBe(197);
    expect(regionTotalForScope('all_regions', NO_SUBDIVISIONS)).toBe(231);
    expect(regionTotalForScope('countries', { ...NO_SUBDIVISIONS, showUsStates: true })).toBe(246);
    expect(regionTotalForScope('countries', { ...NO_SUBDIVISIONS, showCanadaProvinces: true })).toBe(
      209,
    );
    expect(regionTotalForScope('countries', { ...NO_SUBDIVISIONS, showUkNations: true })).toBe(200);
    expect(
      regionTotalForScope('countries', { ...NO_SUBDIVISIONS, showAustraliaStates: true }),
    ).toBe(204);
    expect(regionTotalForScope('countries', all)).toBe(268);
    expect(regionTotalForScope('all_regions', all)).toBe(302);
  });

  it('blanks a 50-state map while keeping its base map', () => {
    resetEditor(createDefaultMapDocument('us_states'));
    useMapEditorStore.getState().beginAiRun();

    expect(useMapEditorStore.getState().doc.baseMap).toBe('us_states');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
    expect(useMapEditorStore.getState().doc.legend).toEqual([]);
  });

  it('blanks a Europe map while keeping its base map and microstate pins', () => {
    resetEditor(createDefaultMapDocument('europe'));
    useMapEditorStore.getState().beginAiRun();

    expect(useMapEditorStore.getState().doc.baseMap).toBe('europe');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
    expect(useMapEditorStore.getState().doc.display.showMicrostates).toBe(true);
  });

  it('blanks a United States map while keeping the territories option', () => {
    const us = createDefaultMapDocument('us_states');
    resetEditor({ ...us, display: { ...us.display, showUsTerritories: true } });
    useMapEditorStore.getState().beginAiRun();

    expect(useMapEditorStore.getState().doc.baseMap).toBe('us_states');
    expect(useMapEditorStore.getState().doc.display.showUsTerritories).toBe(true);
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
  });

  it('reuses the original undo baseline when a second run starts', () => {
    const baseline = useMapEditorStore.getState().doc;
    useMapEditorStore.getState().beginAiRun();
    useMapEditorStore.getState().beginAiRun();

    expect(useMapEditorStore.getState().past).toHaveLength(1);
    expect(useMapEditorStore.getState().aiRunBaseline?.title).toBe(baseline.title);
  });

  it('does not push a duplicate history entry when the generated map completes', () => {
    const baseline = useMapEditorStore.getState().doc;
    useMapEditorStore.getState().beginAiRun();
    const generated = {
      ...createDefaultMapDocument(),
      title: 'Generated map',
      regions: { ZAF: { categoryId: 'cat_1', note: null } },
    };
    useMapEditorStore.getState().finalizeAiDocument(generated, baseline);

    expect(useMapEditorStore.getState().doc.title).toBe('Generated map');
    expect(useMapEditorStore.getState().past).toHaveLength(1);

    useMapEditorStore.getState().undo();
    expect(useMapEditorStore.getState().doc.title).toBe('Existing map');
    expect(Object.keys(useMapEditorStore.getState().doc.regions)).toHaveLength(2);
  });

  it('blanks on the init stream event and clears the run baseline when generation fails', () => {
    const preRun = useMapEditorStore.getState().doc;
    const get = useAiGenerationStore.getState;
    const set = useAiGenerationStore.setState;

    applyAiStreamEvent(
      {
        type: 'init',
        model: 'tesselmapper-ai',
        modelVersion: 'TesselMapper AI',
        scope: 'countries',
        total: 2,
        countries: [
          { iso3: 'AFG', name: 'Afghanistan', isSovereign: true },
          { iso3: 'ALB', name: 'Albania', isSovereign: true },
        ],
        webSearchEnabled: false,
      },
      get,
      set,
      preRun,
    );

    expect(useMapEditorStore.getState().doc.title).toBe('');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
    expect(useMapEditorStore.getState().past).toHaveLength(1);

    applyAiStreamEvent(
      { type: 'error', code: 'GENERATION_FAILED', message: 'boom' },
      get,
      set,
      preRun,
    );
    expect(useMapEditorStore.getState().aiRunBaseline).toBeNull();

    useMapEditorStore.getState().undo();
    expect(useMapEditorStore.getState().doc.title).toBe('Existing map');
  });

  it('clears AI checklist, progress, and error after importing a map', () => {
    useAiGenerationStore.setState({
      isGenerating: true,
      phase: 'planning',
      statusMessage: 'Streaming',
      completed: 3,
      total: 10,
      startedAt: Date.now(),
      durationMs: 123,
      lastCountry: {
        iso3: 'FRA',
        name: 'France',
        categoryLabel: 'High',
        color: '#123456',
        note: null,
      },
      checklist: [
        {
          iso3: 'FRA',
          name: 'France',
          isSovereign: true,
          status: 'done',
          categoryId: 'cat_1',
          categoryLabel: 'High',
          color: '#123456',
        },
      ],
      checklistIndexByIso3: { FRA: 0 },
      error: 'boom',
      overlayDismissed: false,
    });

    useAiGenerationStore.getState().resetGenerationState();
    const state = useAiGenerationStore.getState();
    expect(state.isGenerating).toBe(false);
    expect(state.phase).toBe('idle');
    expect(state.statusMessage).toBe('');
    expect(state.completed).toBe(0);
    expect(state.total).toBe(0);
    expect(state.startedAt).toBeNull();
    expect(state.durationMs).toBeNull();
    expect(state.lastCountry).toBeNull();
    expect(state.checklist).toEqual([]);
    expect(state.checklistIndexByIso3).toEqual({});
    expect(state.error).toBeNull();
    expect(state.overlayDismissed).toBe(true);
  });
});
