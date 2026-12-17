import { beforeEach, describe, expect, it } from 'vitest';
import type { CanonicalMapDocument } from '@/lib/contract/mapContract';
import { createDefaultMapDocument } from '@/features/editor/store/mapDefaults';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import {
  mapDocumentToJson,
  parseMapFileJson,
  serializeMapDocument,
} from '@/lib/mapFile';

describe('compact map file format', () => {
  it('omits every default for a fresh map and restores them on import', () => {
    for (const baseMap of ['world', 'us_states', 'us_history', 'us_counties', 'us_canada', 'canada', 'brazil', 'argentina', 'china', 'australia', 'uk', 'mexico', 'india', 'russia', 'italy', 'japan', 'spain', 'france', 'chile', 'bahamas', 'bangladesh', 'indonesia', 'egypt', 'colombia', 'germany', 'ukraine', 'pakistan', 'north_korea', 'kyrgyzstan', 'turkey', 'norway', 'sweden', 'netherlands', 'new_zealand', 'poland', 'south_korea', 'south_africa', 'europe', 'south_america', 'north_america', 'caribbean', 'africa', 'asia', 'middle_east', 'oceania'] as const) {
      const doc = createDefaultMapDocument(baseMap);

      expect(serializeMapDocument(doc)).toEqual({ tm: 1, m: baseMap });
      expect(mapDocumentToJson(doc).length).toBeLessThan(30);

      const imported = parseMapFileJson(mapDocumentToJson(doc));
      expect(imported).toMatchObject({
        baseMap,
        projection: doc.projection,
        title: doc.title,
        subtitle: doc.subtitle,
        caveat: null,
        display: doc.display,
        legend: doc.legend,
        regions: {},
      });
      expect(imported.legend.map((category) => category.id)).toEqual([
        'cat_1',
        'cat_2',
        'cat_3',
      ]);
    }
  });

  it('round-trips the US history era and drops the default era', () => {
    const base = createDefaultMapDocument('us_history');
    expect(base.usHistoryEra).toBe('1959-present');
    expect(base.projection).toBe('albersUsa');
    expect(serializeMapDocument(base)).toEqual({ tm: 1, m: 'us_history' });

    const doc: CanonicalMapDocument = { ...base, usHistoryEra: '1803-1818' };
    const compact = serializeMapDocument(doc);
    expect(compact).toEqual({ tm: 1, m: 'us_history', e: '1803-1818' });
    const imported = parseMapFileJson(JSON.stringify(compact), 'us_history');
    expect(imported.usHistoryEra).toBe('1803-1818');
    expect(imported.projection).toBe('albersUsa');

    // Territory region codes (TER-XX) survive the compact format's region filter.
    const withTerritory: CanonicalMapDocument = {
      ...base,
      usHistoryEra: '1861-1865',
      regions: {
        VA: { categoryId: base.legend[0].id, note: null },
        'TER-OK': { categoryId: base.legend[1].id, note: 'Indian Territory' },
      },
    };
    const territoryRoundTrip = parseMapFileJson(
      mapDocumentToJson(withTerritory),
      'us_history',
    );
    expect(territoryRoundTrip.regions['TER-OK']).toMatchObject({
      categoryId: 'cat_2',
      note: 'Indian Territory',
    });
    expect(territoryRoundTrip.regions['VA']).toMatchObject({ categoryId: 'cat_1' });

    // A compact file without `e` opens on the default era; unknown eras are rejected.
    expect(parseMapFileJson('{"tm":1,"m":"us_history"}').usHistoryEra).toBe('1959-present');
    expect(() => parseMapFileJson('{"tm":1,"m":"us_history","e":"1600-1700"}')).toThrow();
    // The full document form carries the era too, and other maps never get one.
    expect(
      parseMapFileJson(JSON.stringify({ ...doc, schemaVersion: 1 }), 'us_history').usHistoryEra,
    ).toBe('1803-1818');
    expect(parseMapFileJson('{"tm":1,"m":"us_states"}').usHistoryEra ?? null).toBeNull();
  });

  it('round-trips labels, titles, colors, projection, and region notes', () => {
    const base = createDefaultMapDocument('world');
    const doc: CanonicalMapDocument = {
      ...base,
      title: 'Custom World',
      subtitle: 'Subtitle here',
      caveat: 'Source: test',
      projection: 'equalEarth',
      display: {
        ...base.display,
        backgroundColor: '#112233',
        unassignedColor: '#AABBCC',
        borderWidth: 9,
        showMicrostates: false,
        legendPosition: 'top-right',
      },
      legend: [
        { id: 'cat_a', label: 'Alpha', color: '#112233', description: 'First class' },
        { id: 'cat_b', label: 'Beta', color: '#445566', description: null },
      ],
      regions: {
        FRA: { categoryId: 'cat_b', note: 'French note' },
        USA: { categoryId: 'cat_a', note: null },
      },
    };

    const compact = serializeMapDocument(doc);
    expect(compact).toMatchObject({
      tm: 1,
      m: 'world',
      p: 'equalEarth',
      t: 'Custom World',
      s: 'Subtitle here',
      c: 'Source: test',
    });
    expect(compact.d).toEqual({
      bg: '#112233',
      ua: '#AABBCC',
      bw: 9,
      mi: false,
      lp: 'top-right',
    });
    expect(compact.l).toEqual([
      ['Alpha', '#112233', 'First class'],
      ['Beta', '#445566'],
    ]);
    expect(compact.r).toEqual({ FRA: [1, 'French note'], USA: [0] });
    expect(JSON.stringify(compact).length).toBeLessThan(400);

    const imported = parseMapFileJson(JSON.stringify(compact));
    expect(imported.projection).toBe('equalEarth');
    expect(imported.title).toBe('Custom World');
    expect(imported.subtitle).toBe('Subtitle here');
    expect(imported.caveat).toBe('Source: test');
    expect(imported.display.unassignedColor).toBe('#AABBCC');
    expect(imported.display.borderWidth).toBe(3);
    expect(imported.display.showMicrostates).toBe(false);
    expect(imported.legend).toEqual([
      { id: 'cat_1', label: 'Alpha', color: '#112233', description: 'First class' },
      { id: 'cat_2', label: 'Beta', color: '#445566', description: null },
    ]);
    expect(imported.regions.FRA).toEqual({ categoryId: 'cat_2', note: 'French note' });
    expect(imported.regions.USA).toEqual({ categoryId: 'cat_1', note: null });
  });

  it('expands compact files, fills defaults, and remaps skipped legend entries', () => {
    const imported = parseMapFileJson(
      '{"tm":1,"m":"world","d":{"ua":"#abc","bw":0.25},"l":[["","#111111"],["Keep","#123456"],["Also","#654321","desc"]],"r":{"fra":[1],"USA":[2,""],"bad code":[0],"MCO":[9]}}',
    );

    expect(imported.display.unassignedColor).toBe('#AABBCC');
    expect(imported.display.borderWidth).toBe(0.25);
    expect(imported.display.showMicrostates).toBe(true);
    expect(imported.legend).toEqual([
      { id: 'cat_1', label: 'Keep', color: '#123456', description: null },
      { id: 'cat_2', label: 'Also', color: '#654321', description: 'desc' },
    ]);
    expect(imported.regions).toEqual({
      FRA: { categoryId: 'cat_1', note: null },
      USA: { categoryId: 'cat_2', note: null },
    });
  });

  it('supports an explicitly emptied legend', () => {
    const imported = parseMapFileJson('{"tm":1,"m":"world","l":[],"r":{"FRA":[0]}}');

    expect(imported.legend).toEqual([]);
    expect(imported.regions).toEqual({});
  });

  it('keeps display defaults when imported colors or widths are invalid', () => {
    const defaults = createDefaultMapDocument('world');
    const imported = parseMapFileJson(
      '{"tm":1,"m":"world","d":{"bg":"not-a-color","bw":"wide","lp":"middle"}}',
    );

    expect(imported.display.backgroundColor).toBe(defaults.display.backgroundColor);
    expect(imported.display.borderWidth).toBe(defaults.display.borderWidth);
    expect(imported.display.legendPosition).toBe(defaults.display.legendPosition);
  });

  it('parses files with a UTF-8 BOM', () => {
    const imported = parseMapFileJson('\uFEFF{"tm":1,"m":"world","t":"BOM map"}');
    expect(imported.title).toBe('BOM map');
  });

  it('round-trips the US territories display option', () => {
    const base = createDefaultMapDocument('us_states');
    const doc: CanonicalMapDocument = {
      ...base,
      display: { ...base.display, showUsTerritories: true },
      regions: { PR: { categoryId: 'cat_2', note: 'Territory note' } },
    };

    const compact = serializeMapDocument(doc);
    expect(compact).toMatchObject({ tm: 1, m: 'us_states' });
    expect(compact.d).toEqual({ tr: true });

    const imported = parseMapFileJson(JSON.stringify(compact), 'us_states');
    expect(imported.display.showUsTerritories).toBe(true);
    expect(imported.regions.PR).toEqual({ categoryId: 'cat_2', note: 'Territory note' });
  });

  it('rejects a file whose map type does not match the editor', () => {
    expect(() => parseMapFileJson('{"tm":1,"m":"us_states"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"us_canada"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"canada"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"brazil"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"argentina"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"china"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"australia"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"uk"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"mexico"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"india"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"russia"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"europe"}', 'world')).toThrow(/Wrong map type/);
    expect(() => parseMapFileJson('{"tm":1,"m":"south_america"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"north_america"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"caribbean"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"africa"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"asia"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() => parseMapFileJson('{"tm":1,"m":"oceania"}', 'world')).toThrow(
      /Wrong map type/,
    );
    expect(() =>
      parseMapFileJson(JSON.stringify(createDefaultMapDocument('us_states')), 'world'),
    ).toThrow(/Wrong map type/);

    // The gallery has no expected type and accepts any map type.
    expect(parseMapFileJson('{"tm":1,"m":"us_states"}').baseMap).toBe('us_states');
    expect(parseMapFileJson('{"tm":1,"m":"us_counties"}').baseMap).toBe('us_counties');
    expect(parseMapFileJson('{"tm":1,"m":"us_canada"}').baseMap).toBe('us_canada');
    expect(parseMapFileJson('{"tm":1,"m":"canada"}').baseMap).toBe('canada');
    expect(parseMapFileJson('{"tm":1,"m":"brazil"}').baseMap).toBe('brazil');
    expect(parseMapFileJson('{"tm":1,"m":"argentina"}').baseMap).toBe('argentina');
    expect(parseMapFileJson('{"tm":1,"m":"china"}').baseMap).toBe('china');
    expect(parseMapFileJson('{"tm":1,"m":"australia"}').baseMap).toBe('australia');
    expect(parseMapFileJson('{"tm":1,"m":"uk"}').baseMap).toBe('uk');
    expect(parseMapFileJson('{"tm":1,"m":"mexico"}').baseMap).toBe('mexico');
    expect(parseMapFileJson('{"tm":1,"m":"india"}').baseMap).toBe('india');
    expect(parseMapFileJson('{"tm":1,"m":"russia"}').baseMap).toBe('russia');
    expect(parseMapFileJson('{"tm":1,"m":"italy"}').baseMap).toBe('italy');
    expect(parseMapFileJson('{"tm":1,"m":"japan"}').baseMap).toBe('japan');
    expect(parseMapFileJson('{"tm":1,"m":"spain"}').baseMap).toBe('spain');
    expect(parseMapFileJson('{"tm":1,"m":"france"}').baseMap).toBe('france');
    expect(parseMapFileJson('{"tm":1,"m":"chile"}').baseMap).toBe('chile');
    expect(parseMapFileJson('{"tm":1,"m":"bahamas"}').baseMap).toBe('bahamas');
    expect(parseMapFileJson('{"tm":1,"m":"bangladesh"}').baseMap).toBe('bangladesh');
    expect(parseMapFileJson('{"tm":1,"m":"indonesia"}').baseMap).toBe('indonesia');
    expect(parseMapFileJson('{"tm":1,"m":"egypt"}').baseMap).toBe('egypt');
    expect(parseMapFileJson('{"tm":1,"m":"colombia"}').baseMap).toBe('colombia');
    expect(parseMapFileJson('{"tm":1,"m":"germany"}').baseMap).toBe('germany');
    expect(parseMapFileJson('{"tm":1,"m":"ukraine"}').baseMap).toBe('ukraine');
    expect(parseMapFileJson('{"tm":1,"m":"pakistan"}').baseMap).toBe('pakistan');
    expect(parseMapFileJson('{"tm":1,"m":"north_korea"}').baseMap).toBe('north_korea');
    expect(parseMapFileJson('{"tm":1,"m":"kyrgyzstan"}').baseMap).toBe('kyrgyzstan');
    expect(parseMapFileJson('{"tm":1,"m":"turkey"}').baseMap).toBe('turkey');
    expect(parseMapFileJson('{"tm":1,"m":"norway"}').baseMap).toBe('norway');
    expect(parseMapFileJson('{"tm":1,"m":"sweden"}').baseMap).toBe('sweden');
    expect(parseMapFileJson('{"tm":1,"m":"netherlands"}').baseMap).toBe('netherlands');
    expect(parseMapFileJson('{"tm":1,"m":"new_zealand"}').baseMap).toBe('new_zealand');
    expect(parseMapFileJson('{"tm":1,"m":"poland"}').baseMap).toBe('poland');
    expect(parseMapFileJson('{"tm":1,"m":"south_korea"}').baseMap).toBe('south_korea');
    expect(parseMapFileJson('{"tm":1,"m":"south_africa"}').baseMap).toBe('south_africa');
    expect(parseMapFileJson('{"tm":1,"m":"middle_east"}').baseMap).toBe('middle_east');
    expect(parseMapFileJson('{"tm":1,"m":"europe"}').baseMap).toBe('europe');
    expect(parseMapFileJson('{"tm":1,"m":"south_america"}').baseMap).toBe('south_america');
    expect(parseMapFileJson('{"tm":1,"m":"north_america"}').baseMap).toBe('north_america');
    expect(parseMapFileJson('{"tm":1,"m":"caribbean"}').baseMap).toBe('caribbean');
    expect(parseMapFileJson('{"tm":1,"m":"africa"}').baseMap).toBe('africa');
    expect(parseMapFileJson('{"tm":1,"m":"asia"}').baseMap).toBe('asia');
    expect(parseMapFileJson('{"tm":1,"m":"oceania"}').baseMap).toBe('oceania');
  });

  it('forces the Albers USA projection for US files and validates world projections', () => {
    expect(parseMapFileJson('{"tm":1,"m":"us_states","p":"mercator"}').projection).toBe(
      'albersUsa',
    );
    expect(parseMapFileJson('{"tm":1,"m":"us_counties","p":"equalEarth"}').projection).toBe(
      'albersUsa',
    );
    expect(
      parseMapFileJson('{"tm":1,"m":"us_canada","p":"albersUsa"}').projection,
    ).toBe('naturalEarth1');
    expect(parseMapFileJson('{"tm":1,"m":"us_canada","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"canada","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"canada","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"brazil","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"brazil","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"argentina","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"argentina","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"china","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"china","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"australia","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"australia","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"uk","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"uk","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"mexico","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"mexico","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"india","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"india","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(parseMapFileJson('{"tm":1,"m":"world","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"europe","p":"albersUsa"}').projection).toBe(
      'naturalEarth1',
    );
    expect(parseMapFileJson('{"tm":1,"m":"europe","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(
      parseMapFileJson('{"tm":1,"m":"south_america","p":"albersUsa"}').projection,
    ).toBe('naturalEarth1');
    expect(parseMapFileJson('{"tm":1,"m":"south_america","p":"equalEarth"}').projection).toBe(
      'equalEarth',
    );
    expect(
      parseMapFileJson('{"tm":1,"m":"north_america","p":"albersUsa"}').projection,
    ).toBe('naturalEarth1');
    expect(
      parseMapFileJson('{"tm":1,"m":"caribbean","p":"albersUsa"}').projection,
    ).toBe('naturalEarth1');
    expect(
      parseMapFileJson('{"tm":1,"m":"africa","p":"albersUsa"}').projection,
    ).toBe('naturalEarth1');
    expect(
      parseMapFileJson('{"tm":1,"m":"asia","p":"albersUsa"}').projection,
    ).toBe('naturalEarth1');
    expect(
      parseMapFileJson('{"tm":1,"m":"oceania","p":"albersUsa"}').projection,
    ).toBe('naturalEarth1');
  });

  it('reports invalid JSON, unsupported versions, and missing map types', () => {
    expect(() => parseMapFileJson('{')).toThrow('not valid JSON');
    expect(() => parseMapFileJson('{"tm":2,"m":"world"}')).toThrow(
      'Unsupported map file version.',
    );
    expect(() => parseMapFileJson('{"tm":1}')).toThrow('missing the map type');
    expect(() => parseMapFileJson('[]')).toThrow('missing the map type');
  });

  it('sanitizes imported titles, labels, and notes and preserves empty fields', () => {
    const imported = parseMapFileJson(
      '{"tm":1,"m":"world","t":"  <b>Hello</b>   world  ","l":[["A\\u0000B","#123","  <i>note</i>  "]],"r":{"FRA":[0,"<script>x</script> note"]}}',
    );

    expect(imported.title).toBe('Hello world');
    expect(imported.legend[0]).toEqual({
      id: 'cat_1',
      label: 'A B',
      color: '#112233',
      description: 'note',
    });
    expect(imported.regions.FRA).toEqual({ categoryId: 'cat_1', note: 'x note' });

    const empty = parseMapFileJson('{"tm":1,"m":"world","t":"","s":null}');
    expect(empty.title).toBe('');
    expect(empty.subtitle).toBeNull();
  });

  it('accepts a full canonical document and remaps its category IDs', () => {
    const us = createDefaultMapDocument('us_states');
    const full: CanonicalMapDocument = {
      ...us,
      projection: 'naturalEarth1',
      title: 'Full import',
      legend: [
        { id: 'high', label: 'High', color: '#112233', description: 'High desc' },
        { id: 'low', label: 'Low', color: '#445566', description: null },
      ],
      regions: {
        CA: { categoryId: 'low', note: 'State note' },
        TX: { categoryId: 'missing', note: null },
      },
    };

    const imported = parseMapFileJson(JSON.stringify(full), 'us_states');
    expect(imported.projection).toBe('albersUsa');
    expect(imported.title).toBe('Full import');
    expect(imported.legend.map((category) => category.id)).toEqual(['cat_1', 'cat_2']);
    expect(imported.regions).toEqual({
      CA: { categoryId: 'cat_2', note: 'State note' },
    });
  });
});

describe('editor import action', () => {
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

  it('takes over the imported map type, clears undo history, and writes nothing to localStorage', () => {
    useMapEditorStore.getState().paintRegionWithCategory('FRA', 'cat_1');
    const imported = parseMapFileJson(
      '{"tm":1,"m":"us_states","t":"Imported States","r":{"CA":[1,"West"]}}',
    );

    useMapEditorStore.getState().importDocument(imported);
    const state = useMapEditorStore.getState();
    expect(state.doc.baseMap).toBe('us_states');
    expect(state.doc.title).toBe('Imported States');
    expect(state.doc.regions.CA).toEqual({ categoryId: 'cat_2', note: 'West' });
    expect(state.past).toEqual([]);
    expect(state.future).toEqual([]);
    expect(state.activeCategoryId).toBe('cat_1');
    expect(state.selectedRegionId).toBeNull();
    expect(state.aiRunBaseline).toBeNull();
    expect(state.pendingImportBaseMap).toBeNull();

    // Maps are session-only: the imported map is never written to localStorage.
    expect(window.localStorage.length).toBe(0);
  });

  it('adopts a gallery-staged import once on editor entry, then resets on the next visit', () => {
    const imported = parseMapFileJson(
      '{"tm":1,"m":"us_states","t":"Staged States","r":{"CA":[1,"West"]}}',
    );

    useMapEditorStore.getState().stageImportedDocument(imported);
    expect(useMapEditorStore.getState().pendingImportBaseMap).toBe('us_states');

    useMapEditorStore.getState().startEditorSession('us_states');
    expect(useMapEditorStore.getState().doc.title).toBe('Staged States');
    expect(useMapEditorStore.getState().doc.regions.CA).toBeTruthy();
    expect(useMapEditorStore.getState().pendingImportBaseMap).toBeNull();

    // Leaving the editor and coming back resets to the default map.
    useMapEditorStore.getState().startEditorSession('us_states');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
    expect(useMapEditorStore.getState().doc.title).toBe('Untitled United States Map');
  });
});
