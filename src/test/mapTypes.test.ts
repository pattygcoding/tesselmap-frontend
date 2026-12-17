import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearLegacyDraftStorage,
  createBlankMapDocument,
  createDefaultMapDocument,
} from '@/features/editor/store/mapDefaults';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';

function resetEditor(): void {
  const doc = createDefaultMapDocument();
  useMapEditorStore.setState({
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
}

describe('map type default documents', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetEditor();
  });

  it('creates a US-only default document with correct defaults', () => {
    const doc = createDefaultMapDocument('us_states');

    expect(doc.baseMap).toBe('us_states');
    expect(doc.projection).toBe('albersUsa');
    expect(doc.title).toBe('Untitled United States Map');
    expect(doc.subtitle).toBe('Click any state or territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.display.showUsTerritories).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a US history default document on the present-day era', () => {
    const doc = createDefaultMapDocument('us_history');

    expect(doc.baseMap).toBe('us_history');
    expect(doc.usHistoryEra).toBe('1959-present');
    expect(doc.projection).toBe('albersUsa');
    expect(doc.title).toBe('Untitled US History Map');
    expect(doc.subtitle).toBe('Click any state or territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    // The history map shows the era's territories by default; the US states map keeps the
    // five inhabited territories as an opt-in.
    expect(doc.display.showUsTerritories).toBe(true);
    expect(createDefaultMapDocument('us_states').display.showUsTerritories).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.legend).toHaveLength(3);

    // A blank canvas during an AI run keeps the selected era.
    const blank = createBlankMapDocument({
      ...doc,
      usHistoryEra: '1776-1783',
    });
    expect(blank.usHistoryEra).toBe('1776-1783');
    // Switching era is one undo step and leaves the other maps alone.
    useMapEditorStore.getState().loadMapDocument('us_history');
    useMapEditorStore.getState().setUsHistoryEra('1861-1865');
    expect(useMapEditorStore.getState().doc.usHistoryEra).toBe('1861-1865');
    useMapEditorStore.getState().undo();
    expect(useMapEditorStore.getState().doc.usHistoryEra).toBe('1959-present');
  });

  it('creates a Europe default document with fitted projection and microstate pins', () => {
    const doc = createDefaultMapDocument('europe');

    expect(doc.baseMap).toBe('europe');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Europe Map');
    expect(doc.subtitle).toBe('Click any country or microstate pin to color it');
    expect(doc.display.showMicrostates).toBe(true);
    expect(doc.display.showCountryNames).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-left');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a South America default document without microstate pins', () => {
    const doc = createDefaultMapDocument('south_america');

    expect(doc.baseMap).toBe('south_america');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled South America Map');
    expect(doc.subtitle).toBe('Click any country or territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-left');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a North America default document with Caribbean microstate pins', () => {
    const doc = createDefaultMapDocument('north_america');

    expect(doc.baseMap).toBe('north_america');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled North America Map');
    expect(doc.subtitle).toBe('Click any country or territory to color it');
    expect(doc.display.showMicrostates).toBe(true);
    expect(doc.display.showCountryNames).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-left');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a Caribbean default document with island pins', () => {
    const doc = createDefaultMapDocument('caribbean');

    expect(doc.baseMap).toBe('caribbean');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Caribbean Map');
    expect(doc.subtitle).toBe('Click any island or territory to color it');
    expect(doc.display.showMicrostates).toBe(true);
    expect(doc.display.showCountryNames).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-left');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates an Africa default document with island pins', () => {
    const doc = createDefaultMapDocument('africa');

    expect(doc.baseMap).toBe('africa');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Africa Map');
    expect(doc.subtitle).toBe('Click any country or territory to color it');
    expect(doc.display.showMicrostates).toBe(true);
    expect(doc.display.showCountryNames).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-left');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates an Asia default document with small-state pins', () => {
    const doc = createDefaultMapDocument('asia');

    expect(doc.baseMap).toBe('asia');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Asia Map');
    expect(doc.subtitle).toBe('Click any country or territory to color it');
    expect(doc.display.showMicrostates).toBe(true);
    expect(doc.display.showCountryNames).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-left');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates an Oceania default document with island pins', () => {
    const doc = createDefaultMapDocument('oceania');

    expect(doc.baseMap).toBe('oceania');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Oceania Map');
    expect(doc.subtitle).toBe('Click any country or territory to color it');
    expect(doc.display.showMicrostates).toBe(true);
    expect(doc.display.showCountryNames).toBe(false);
    expect(doc.display.legendPosition).toBe('bottom-left');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a US + Canada default document with state and province labels', () => {
    const doc = createDefaultMapDocument('us_canada');

    expect(doc.baseMap).toBe('us_canada');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled US & Canada Map');
    expect(doc.subtitle).toBe('Click any state, province, or territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a Canada default document with province and territory labels', () => {
    const doc = createDefaultMapDocument('canada');

    expect(doc.baseMap).toBe('canada');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Canada Map');
    expect(doc.subtitle).toBe('Click any province or territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a Brazil default document with state labels', () => {
    const doc = createDefaultMapDocument('brazil');

    expect(doc.baseMap).toBe('brazil');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Brazil Map');
    expect(doc.subtitle).toBe('Click any state to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates an Argentina default document with province labels', () => {
    const doc = createDefaultMapDocument('argentina');

    expect(doc.baseMap).toBe('argentina');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Argentina Map');
    expect(doc.subtitle).toBe('Click any province to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a China default document with province and region labels', () => {
    const doc = createDefaultMapDocument('china');

    expect(doc.baseMap).toBe('china');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled China Map');
    expect(doc.subtitle).toBe('Click any province or region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates an Australia default document with state and territory labels', () => {
    const doc = createDefaultMapDocument('australia');

    expect(doc.baseMap).toBe('australia');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Australia Map');
    expect(doc.subtitle).toBe('Click any state or territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a United Kingdom default document with nation labels', () => {
    const doc = createDefaultMapDocument('uk');

    expect(doc.baseMap).toBe('uk');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled United Kingdom Map');
    expect(doc.subtitle).toBe('Click any nation to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates a Mexico default document with state labels', () => {
    const doc = createDefaultMapDocument('mexico');

    expect(doc.baseMap).toBe('mexico');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Mexico Map');
    expect(doc.subtitle).toBe('Click any state or region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.legend).toHaveLength(3);
  });

  it('creates an India default document with state labels', () => {
    const doc = createDefaultMapDocument('india');

    expect(doc.baseMap).toBe('india');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled India Map');
    expect(doc.subtitle).toBe('Click any state or union territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.display.showUsStates).toBe(false);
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

  it('creates a national county default document with all-county context', () => {
    const doc = createDefaultMapDocument('us_counties');
    expect(doc.baseMap).toBe('us_counties');
    expect(doc.projection).toBe('albersUsa');
    expect(doc.title).toBe('Untitled US County Map');
    expect(doc.subtitle).toBe('Click any county to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a South Africa default document with province labels', () => {
    const doc = createDefaultMapDocument('south_africa');
    expect(doc.baseMap).toBe('south_africa');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled South Africa Map');
    expect(doc.subtitle).toBe('Click any province to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Middle East default document with country labels and the Bahrain pin', () => {
    const doc = createDefaultMapDocument('middle_east');
    expect(doc.baseMap).toBe('middle_east');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Middle East Map');
    expect(doc.subtitle).toBe('Click any country to color it');
    expect(doc.display.showMicrostates).toBe(true);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Japan default document with prefecture labels', () => {
    const doc = createDefaultMapDocument('japan');
    expect(doc.baseMap).toBe('japan');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Japan Map');
    expect(doc.subtitle).toBe('Click any prefecture to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates an Italy default document with region labels', () => {
    const doc = createDefaultMapDocument('italy');
    expect(doc.baseMap).toBe('italy');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Italy Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Spain default document with region labels', () => {
    const doc = createDefaultMapDocument('spain');
    expect(doc.baseMap).toBe('spain');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Spain Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a France default document with region labels', () => {
    const doc = createDefaultMapDocument('france');
    expect(doc.baseMap).toBe('france');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled France Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Chile default document with region labels', () => {
    const doc = createDefaultMapDocument('chile');
    expect(doc.baseMap).toBe('chile');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Chile Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Bahamas default document with district labels', () => {
    const doc = createDefaultMapDocument('bahamas');
    expect(doc.baseMap).toBe('bahamas');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Bahamas Map');
    expect(doc.subtitle).toBe('Click any district to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates an Indonesia default document with province labels', () => {
    const doc = createDefaultMapDocument('indonesia');
    expect(doc.baseMap).toBe('indonesia');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Indonesia Map');
    expect(doc.subtitle).toBe('Click any province to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Bangladesh default document with division labels', () => {
    const doc = createDefaultMapDocument('bangladesh');
    expect(doc.baseMap).toBe('bangladesh');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Bangladesh Map');
    expect(doc.subtitle).toBe('Click any division to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates an Egypt default document with governorate labels', () => {
    const doc = createDefaultMapDocument('egypt');
    expect(doc.baseMap).toBe('egypt');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Egypt Map');
    expect(doc.subtitle).toBe('Click any governorate to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Colombia default document with department labels', () => {
    const doc = createDefaultMapDocument('colombia');
    expect(doc.baseMap).toBe('colombia');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Colombia Map');
    expect(doc.subtitle).toBe('Click any department to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Germany default document with state labels', () => {
    const doc = createDefaultMapDocument('germany');
    expect(doc.baseMap).toBe('germany');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Germany Map');
    expect(doc.subtitle).toBe('Click any state to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Ukraine default document with region labels', () => {
    const doc = createDefaultMapDocument('ukraine');
    expect(doc.baseMap).toBe('ukraine');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Ukraine Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Pakistan default document with region labels', () => {
    const doc = createDefaultMapDocument('pakistan');
    expect(doc.baseMap).toBe('pakistan');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Pakistan Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a South Korea default document with region labels', () => {
    const doc = createDefaultMapDocument('south_korea');
    expect(doc.baseMap).toBe('south_korea');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled South Korea Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Poland default document with voivodeship labels', () => {
    const doc = createDefaultMapDocument('poland');
    expect(doc.baseMap).toBe('poland');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Poland Map');
    expect(doc.subtitle).toBe('Click any voivodeship to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a New Zealand default document with region labels', () => {
    const doc = createDefaultMapDocument('new_zealand');
    expect(doc.baseMap).toBe('new_zealand');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled New Zealand Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Netherlands default document with province labels', () => {
    const doc = createDefaultMapDocument('netherlands');
    expect(doc.baseMap).toBe('netherlands');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Netherlands Map');
    expect(doc.subtitle).toBe('Click any province to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Sweden default document with county labels', () => {
    const doc = createDefaultMapDocument('sweden');
    expect(doc.baseMap).toBe('sweden');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Sweden Map');
    expect(doc.subtitle).toBe('Click any county to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Norway default document with county labels', () => {
    const doc = createDefaultMapDocument('norway');
    expect(doc.baseMap).toBe('norway');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Norway Map');
    expect(doc.subtitle).toBe('Click any county to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Turkey default document with province labels', () => {
    const doc = createDefaultMapDocument('turkey');
    expect(doc.baseMap).toBe('turkey');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Turkey Map');
    expect(doc.subtitle).toBe('Click any province to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Kyrgyzstan default document with region labels', () => {
    const doc = createDefaultMapDocument('kyrgyzstan');
    expect(doc.baseMap).toBe('kyrgyzstan');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Kyrgyzstan Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a North Korea default document with region labels', () => {
    const doc = createDefaultMapDocument('north_korea');
    expect(doc.baseMap).toBe('north_korea');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled North Korea Map');
    expect(doc.subtitle).toBe('Click any region to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });

  it('creates a Russia default document with region labels', () => {
    const doc = createDefaultMapDocument('russia');
    expect(doc.baseMap).toBe('russia');
    expect(doc.projection).toBe('naturalEarth1');
    expect(doc.title).toBe('Untitled Russia Map');
    expect(doc.subtitle).toBe('Click any federal subject to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
  });
});

describe('session-only map state', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetEditor();
  });

  it('never writes painted regions, legend edits, or titles to localStorage', () => {
    const store = useMapEditorStore.getState();
    store.paintRegionWithCategory('FRA', 'cat_1');
    store.addCategory('Fourth');
    store.setTitle('Custom title');

    expect(window.localStorage.length).toBe(0);
  });

  it('resets the map when the editor is entered again for the same map type', () => {
    useMapEditorStore.getState().paintRegionWithCategory('FRA', 'cat_1');
    useMapEditorStore.getState().startEditorSession('world');

    const state = useMapEditorStore.getState();
    expect(state.doc.baseMap).toBe('world');
    expect(state.doc.regions).toEqual({});
    expect(state.past).toEqual([]);
    expect(state.future).toEqual([]);
  });

  it('resets instead of restoring per-map drafts when switching map types', () => {
    useMapEditorStore.getState().paintRegionWithCategory('FRA', 'cat_1');
    useMapEditorStore.getState().startEditorSession('us_states');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('us_states');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});

    useMapEditorStore.getState().paintRegionWithCategory('CA', 'cat_2');
    useMapEditorStore.getState().startEditorSession('world');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('world');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
    expect(window.localStorage.length).toBe(0);
  });

  it('adopts a gallery-staged import once and clears a staged import for another map', () => {
    const staged = createDefaultMapDocument('us_states');
    staged.regions = { CA: { categoryId: 'cat_1', note: null } };
    useMapEditorStore.getState().stageImportedDocument(staged);

    // Opening a different map discards the staged import instead of adopting it later.
    useMapEditorStore.getState().startEditorSession('world');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('world');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
    expect(useMapEditorStore.getState().pendingImportBaseMap).toBeNull();

    useMapEditorStore.getState().stageImportedDocument(staged);
    useMapEditorStore.getState().startEditorSession('us_states');
    expect(useMapEditorStore.getState().doc.regions.CA).toBeTruthy();

    // Leaving and returning does not resurrect the import.
    useMapEditorStore.getState().startEditorSession('us_states');
    expect(useMapEditorStore.getState().doc.regions).toEqual({});
  });

  it('removes legacy draft documents without touching other stored keys', () => {
    window.localStorage.setItem('tesselmapper:world-draft:v1', '{"old":true}');
    window.localStorage.setItem('tesselmapper:us-states-draft:v1', '{"old":true}');
    window.localStorage.setItem('tesselmapper:recent-colors:v1', '["#00853E"]');
    window.localStorage.setItem('unrelated', 'keep');

    clearLegacyDraftStorage();

    expect(window.localStorage.getItem('tesselmapper:world-draft:v1')).toBeNull();
    expect(window.localStorage.getItem('tesselmapper:us-states-draft:v1')).toBeNull();
    expect(window.localStorage.getItem('tesselmapper:recent-colors:v1')).toBe('["#00853E"]');
    expect(window.localStorage.getItem('unrelated')).toBe('keep');
  });
});



