import { beforeEach, describe, expect, it } from 'vitest';
import { createDefaultMapDocument } from '../features/editor/store/mapDefaults';
import { useMapEditorStore } from '../features/editor/store/useMapEditorStore';
import { parseSseFrame } from '../features/ai/aiStreamClient';
import { useAiGenerationStore } from '../features/ai/useAiGenerationStore';
import { applyAiStreamEvent } from '../features/ai/aiStreamReducer';

describe('AI real-time streaming & map population', () => {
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
    useAiGenerationStore.setState({
      isGenerating: true,
      phase: 'planning',
      completed: 0,
      total: 197,
      checklist: [],
      checklistIndexByIso3: {},
      displayMode: 'realtime',
      error: null,
      lastCountry: null,
    });
  });

  it('parses SSE frames cleanly', () => {
    const ev = parseSseFrame(
      'event: country\ndata: {"type":"country","iso3":"AFG","name":"Afghanistan","categoryId":"cat_prohibited","categoryLabel":"Prohibited","color":"#B91C1C","note":"Emirate ban","completed":1,"total":197}',
    );
    expect(ev).toMatchObject({
      type: 'country',
      iso3: 'AFG',
      name: 'Afghanistan',
      completed: 1,
      total: 197,
    });
  });

  it('populates countries live on the map and records a single undo snapshot on completion', () => {
    const preRun = useMapEditorStore.getState().doc;
    const get = useAiGenerationStore.getState;
    const set = useAiGenerationStore.setState;

    applyAiStreamEvent(
      {
        type: 'init',
        model: 'tesselmapper-ai',
        modelVersion: 'TesselMapper AI',
        scope: 'countries',
        total: 3,
        countries: [
          { iso3: 'AFG', name: 'Afghanistan', isSovereign: true },
          { iso3: 'ALB', name: 'Albania', isSovereign: true },
          { iso3: 'AND', name: 'Andorra', isSovereign: true },
        ],
        webSearchEnabled: true,
      },
      get,
      set,
      preRun,
    );

    applyAiStreamEvent(
      {
        type: 'plan',
        completed: 0,
        total: 3,
        plan: {
          title: 'Alcohol Legality (1914)',
          subtitle: 'Historical status',
          caveat: 'Shown on modern borders.',
          confidence: 'medium',
          legend: [
            { id: 'cat_prohibited', label: 'Prohibited', color: '#B91C1C', description: null },
            { id: 'cat_legal', label: 'Legal', color: '#2563EB', description: null },
          ],
        },
      },
      get,
      set,
      preRun,
    );

    applyAiStreamEvent(
      {
        type: 'country',
        iso3: 'AFG',
        name: 'Afghanistan',
        categoryId: 'cat_prohibited',
        categoryLabel: 'Prohibited',
        color: '#B91C1C',
        note: 'Emirate of Afghanistan prohibited alcohol.',
        completed: 1,
        total: 3,
      },
      get,
      set,
      preRun,
    );

    // Real-time update already painted AFG on the map before stream completes
    expect(useMapEditorStore.getState().doc.regions.AFG?.categoryId).toBe('cat_prohibited');
    expect(useAiGenerationStore.getState().completed).toBe(1);
    expect(useAiGenerationStore.getState().checklist[0]).toMatchObject({
      iso3: 'AFG',
      status: 'done',
      categoryLabel: 'Prohibited',
    });

    const finalDoc = {
      ...useMapEditorStore.getState().doc,
      regions: {
        AFG: { categoryId: 'cat_prohibited', note: 'Emirate of Afghanistan prohibited alcohol.' },
        ALB: { categoryId: 'cat_legal', note: 'Principality of Albania permitted regulated trade.' },
        AND: { categoryId: 'cat_legal', note: 'Andorra allowed wine and spirits.' },
      },
    };

    const finished = applyAiStreamEvent(
      {
        type: 'complete',
        document: finalDoc,
        completed: 3,
        total: 3,
        durationMs: 4200,
      },
      get,
      set,
      preRun,
    );

    expect(finished).toBe(true);
    expect(Object.keys(useMapEditorStore.getState().doc.regions)).toHaveLength(3);
    expect(useMapEditorStore.getState().past).toHaveLength(1);

    // Single undo restores the pre-AI map cleanly
    useMapEditorStore.getState().undo();
    expect(useMapEditorStore.getState().doc.title).toBe('Untitled World Map');
    expect(Object.keys(useMapEditorStore.getState().doc.regions)).toHaveLength(0);
  });
});
