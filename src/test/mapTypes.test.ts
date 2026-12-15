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
    expect(doc.title).toBe('Untitled United States Map');
    expect(doc.subtitle).toBe('Click any state or territory to color it');
    expect(doc.display.showMicrostates).toBe(false);
    expect(doc.display.showUsStates).toBe(false);
    expect(doc.display.showUsTerritories).toBe(false);
    expect(doc.display.showCountryNames).toBe(true);
    expect(doc.display.legendPosition).toBe('bottom-right');
    expect(doc.legend).toHaveLength(3);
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

  it('migrates the pre-rebrand US default title and subtitle', () => {
    const us = createDefaultMapDocument('us_states');
    window.localStorage.setItem(
      'tesselmapper:us-states-draft:v1',
      JSON.stringify({
        ...us,
        title: 'Untitled US Map',
        subtitle: 'Click any state to color it',
      }),
    );

    const doc = loadSavedDocument('us_states');
    expect(doc.title).toBe('Untitled United States Map');
    expect(doc.subtitle).toBe('Click any state or territory to color it');
  });

  it('keeps a custom US title while migrating the old subheading', () => {
    const us = createDefaultMapDocument('us_states');
    window.localStorage.setItem(
      'tesselmapper:us-states-draft:v1',
      JSON.stringify({
        ...us,
        title: 'Sales by state',
        subtitle: 'Click any state to color it',
      }),
    );

    const doc = loadSavedDocument('us_states');
    expect(doc.title).toBe('Sales by state');
    expect(doc.subtitle).toBe('Click any state or territory to color it');
  });

  it('keeps a separate draft for the Europe map', () => {
    useMapEditorStore.getState().loadMapDocument('europe');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('europe');
    useMapEditorStore.getState().paintRegionWithCategory('FRA', 'cat_3');

    expect(loadSavedDocument('europe').regions.FRA?.categoryId).toBe('cat_3');
    // Painting France on the Europe map never touches the world or US drafts.
    expect(loadSavedDocument('world').regions.FRA).toBeUndefined();
    expect(loadSavedDocument('us_states').regions.FRA).toBeUndefined();
  });

  it('keeps a separate draft for the South America map', () => {
    useMapEditorStore.getState().loadMapDocument('south_america');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('south_america');
    useMapEditorStore.getState().paintRegionWithCategory('BRA', 'cat_2');

    expect(loadSavedDocument('south_america').regions.BRA?.categoryId).toBe('cat_2');
    // Painting Brazil on the South America map never touches the world or US drafts.
    expect(loadSavedDocument('world').regions.BRA).toBeUndefined();
    expect(loadSavedDocument('us_states').regions.BRA).toBeUndefined();
  });

  it('keeps a separate draft for the North America map', () => {
    useMapEditorStore.getState().loadMapDocument('north_america');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('north_america');
    useMapEditorStore.getState().paintRegionWithCategory('CAN', 'cat_3');

    expect(loadSavedDocument('north_america').regions.CAN?.categoryId).toBe('cat_3');
    expect(loadSavedDocument('world').regions.CAN).toBeUndefined();
    expect(loadSavedDocument('south_america').regions.CAN).toBeUndefined();
  });

  it('keeps a separate draft for the Caribbean map', () => {
    useMapEditorStore.getState().loadMapDocument('caribbean');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('caribbean');
    useMapEditorStore.getState().paintRegionWithCategory('CUB', 'cat_2');

    expect(loadSavedDocument('caribbean').regions.CUB?.categoryId).toBe('cat_2');
    expect(loadSavedDocument('world').regions.CUB).toBeUndefined();
    expect(loadSavedDocument('north_america').regions.CUB).toBeUndefined();
  });

  it('keeps a separate draft for the Africa map', () => {
    useMapEditorStore.getState().loadMapDocument('africa');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('africa');
    useMapEditorStore.getState().paintRegionWithCategory('ZAF', 'cat_3');

    expect(loadSavedDocument('africa').regions.ZAF?.categoryId).toBe('cat_3');
    expect(loadSavedDocument('world').regions.ZAF).toBeUndefined();
    expect(loadSavedDocument('europe').regions.ZAF).toBeUndefined();
  });

  it('keeps a separate draft for the Asia map', () => {
    useMapEditorStore.getState().loadMapDocument('asia');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('asia');
    useMapEditorStore.getState().paintRegionWithCategory('JPN', 'cat_2');

    expect(loadSavedDocument('asia').regions.JPN?.categoryId).toBe('cat_2');
    expect(loadSavedDocument('world').regions.JPN).toBeUndefined();
    expect(loadSavedDocument('africa').regions.JPN).toBeUndefined();
  });

  it('keeps a separate draft for the Oceania map', () => {
    useMapEditorStore.getState().loadMapDocument('oceania');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('oceania');
    useMapEditorStore.getState().paintRegionWithCategory('NZL', 'cat_3');

    expect(loadSavedDocument('oceania').regions.NZL?.categoryId).toBe('cat_3');
    expect(loadSavedDocument('world').regions.NZL).toBeUndefined();
    expect(loadSavedDocument('asia').regions.NZL).toBeUndefined();
  });

  it('keeps a separate draft for the US + Canada map', () => {
    useMapEditorStore.getState().loadMapDocument('us_canada');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('us_canada');
    useMapEditorStore.getState().paintRegionWithCategory('CA-ON', 'cat_2');

    expect(loadSavedDocument('us_canada').regions['CA-ON']?.categoryId).toBe('cat_2');
    expect(loadSavedDocument('world').regions['CA-ON']).toBeUndefined();
    expect(loadSavedDocument('us_states').regions['CA-ON']).toBeUndefined();
  });

  it('keeps a separate draft for the Canada map', () => {
    useMapEditorStore.getState().loadMapDocument('canada');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('canada');
    useMapEditorStore.getState().paintRegionWithCategory('CA-ON', 'cat_2');

    expect(loadSavedDocument('canada').regions['CA-ON']?.categoryId).toBe('cat_2');
    // Painting Ontario on the Canada map never touches the US + Canada or world drafts.
    expect(loadSavedDocument('us_canada').regions['CA-ON']).toBeUndefined();
    expect(loadSavedDocument('world').regions['CA-ON']).toBeUndefined();
  });

  it('keeps a separate draft for the Brazil map', () => {
    useMapEditorStore.getState().loadMapDocument('brazil');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('brazil');
    useMapEditorStore.getState().paintRegionWithCategory('BR-SP', 'cat_2');

    expect(loadSavedDocument('brazil').regions['BR-SP']?.categoryId).toBe('cat_2');
    // Painting São Paulo on the Brazil map never touches the South America or world drafts.
    expect(loadSavedDocument('south_america').regions['BR-SP']).toBeUndefined();
    expect(loadSavedDocument('world').regions['BR-SP']).toBeUndefined();
  });

  it('keeps a separate draft for the Argentina map', () => {
    useMapEditorStore.getState().loadMapDocument('argentina');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('argentina');
    useMapEditorStore.getState().paintRegionWithCategory('AR-X', 'cat_2');

    expect(loadSavedDocument('argentina').regions['AR-X']?.categoryId).toBe('cat_2');
    // Painting Córdoba on the Argentina map never touches the South America or world drafts.
    expect(loadSavedDocument('south_america').regions['AR-X']).toBeUndefined();
    expect(loadSavedDocument('world').regions['AR-X']).toBeUndefined();
  });

  it('keeps a separate draft for the China map', () => {
    useMapEditorStore.getState().loadMapDocument('china');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('china');
    useMapEditorStore.getState().paintRegionWithCategory('CN-SC', 'cat_2');

    expect(loadSavedDocument('china').regions['CN-SC']?.categoryId).toBe('cat_2');
    // Painting Sichuan on the China map never touches the Asia or world drafts.
    expect(loadSavedDocument('asia').regions['CN-SC']).toBeUndefined();
    expect(loadSavedDocument('world').regions['CN-SC']).toBeUndefined();
  });

  it('keeps a separate draft for the Australia map', () => {
    useMapEditorStore.getState().loadMapDocument('australia');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('australia');
    useMapEditorStore.getState().paintRegionWithCategory('AU-VIC', 'cat_2');

    expect(loadSavedDocument('australia').regions['AU-VIC']?.categoryId).toBe('cat_2');
    // Painting Victoria on the Australia map never touches the Oceania or world drafts.
    expect(loadSavedDocument('oceania').regions['AU-VIC']).toBeUndefined();
    expect(loadSavedDocument('world').regions['AU-VIC']).toBeUndefined();
  });

  it('keeps a separate draft for the United Kingdom map', () => {
    useMapEditorStore.getState().loadMapDocument('uk');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('uk');
    useMapEditorStore.getState().paintRegionWithCategory('GB-SCT', 'cat_2');

    expect(loadSavedDocument('uk').regions['GB-SCT']?.categoryId).toBe('cat_2');
    // Painting Scotland on the UK map never touches the Europe or world drafts.
    expect(loadSavedDocument('europe').regions['GB-SCT']).toBeUndefined();
    expect(loadSavedDocument('world').regions['GB-SCT']).toBeUndefined();
  });

  it('keeps a separate draft for the Mexico map', () => {
    useMapEditorStore.getState().loadMapDocument('mexico');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('mexico');
    useMapEditorStore.getState().paintRegionWithCategory('MX-JAL', 'cat_2');

    expect(loadSavedDocument('mexico').regions['MX-JAL']?.categoryId).toBe('cat_2');
    // Painting Jalisco on the Mexico map never touches the North America or world drafts.
    expect(loadSavedDocument('north_america').regions['MX-JAL']).toBeUndefined();
    expect(loadSavedDocument('world').regions['MX-JAL']).toBeUndefined();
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

  it('keeps a separate draft for the national county map', () => {
    useMapEditorStore.getState().loadMapDocument('us_counties');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('us_counties');
    useMapEditorStore.getState().paintRegionWithCategory('48201', 'cat_2');
    expect(loadSavedDocument('us_counties').regions['48201']?.categoryId).toBe('cat_2');
    // Painting Harris County on the national map never touches the Texas draft.
    expect(loadSavedDocument('us_counties_tx').regions['48201']).toBeUndefined();
    expect(loadSavedDocument('world').regions['48201']).toBeUndefined();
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

  it('keeps a separate draft for the South Africa map', () => {
    useMapEditorStore.getState().loadMapDocument('south_africa');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('south_africa');
    useMapEditorStore.getState().paintRegionWithCategory('ZA-GP', 'cat_2');
    expect(loadSavedDocument('south_africa').regions['ZA-GP']?.categoryId).toBe('cat_2');
    // Painting Gauteng on the South Africa map never touches the Africa or world drafts.
    expect(loadSavedDocument('africa').regions['ZA-GP']).toBeUndefined();
    expect(loadSavedDocument('world').regions['ZA-GP']).toBeUndefined();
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

  it('keeps a separate draft for the Middle East map', () => {
    useMapEditorStore.getState().loadMapDocument('middle_east');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('middle_east');
    useMapEditorStore.getState().paintRegionWithCategory('SAU', 'cat_2');
    expect(loadSavedDocument('middle_east').regions.SAU?.categoryId).toBe('cat_2');
    // Painting Saudi Arabia on the Middle East map never touches the Asia or world drafts.
    expect(loadSavedDocument('asia').regions.SAU).toBeUndefined();
    expect(loadSavedDocument('world').regions.SAU).toBeUndefined();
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

  it('keeps a separate draft for the Japan map', () => {
    useMapEditorStore.getState().loadMapDocument('japan');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('japan');
    useMapEditorStore.getState().paintRegionWithCategory('JP-13', 'cat_2');
    expect(loadSavedDocument('japan').regions['JP-13']?.categoryId).toBe('cat_2');
    // Painting Tokyo on the Japan map never touches the Asia or world drafts.
    expect(loadSavedDocument('asia').regions['JP-13']).toBeUndefined();
    expect(loadSavedDocument('world').regions['JP-13']).toBeUndefined();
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

  it('keeps a separate draft for the Italy map', () => {
    useMapEditorStore.getState().loadMapDocument('italy');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('italy');
    useMapEditorStore.getState().paintRegionWithCategory('IT-25', 'cat_2');
    expect(loadSavedDocument('italy').regions['IT-25']?.categoryId).toBe('cat_2');
    // Painting Lombardy on the Italy map never touches the Europe or world drafts.
    expect(loadSavedDocument('europe').regions['IT-25']).toBeUndefined();
    expect(loadSavedDocument('world').regions['IT-25']).toBeUndefined();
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

  it('keeps a separate draft for the Russia map', () => {
    useMapEditorStore.getState().loadMapDocument('russia');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('russia');
    useMapEditorStore.getState().paintRegionWithCategory('RU-TA', 'cat_2');
    expect(loadSavedDocument('russia').regions['RU-TA']?.categoryId).toBe('cat_2');
    // Painting Tatarstan on the Russia map never touches the Asia or world drafts.
    expect(loadSavedDocument('asia').regions['RU-TA']).toBeUndefined();
    expect(loadSavedDocument('world').regions['RU-TA']).toBeUndefined();
  });

  it('keeps a separate draft for the India map', () => {
    useMapEditorStore.getState().loadMapDocument('india');
    expect(useMapEditorStore.getState().doc.baseMap).toBe('india');
    useMapEditorStore.getState().paintRegionWithCategory('IN-KA', 'cat_2');

    expect(loadSavedDocument('india').regions['IN-KA']?.categoryId).toBe('cat_2');
    // Painting Karnataka on the India map never touches the Asia or world drafts.
    expect(loadSavedDocument('asia').regions['IN-KA']).toBeUndefined();
    expect(loadSavedDocument('world').regions['IN-KA']).toBeUndefined();
  });

  it('does not load a draft saved for a different base map', () => {
    window.localStorage.setItem(
      'tesselmapper:us-states-draft:v1',
      JSON.stringify({ ...createDefaultMapDocument('world'), baseMap: 'world' }),
    );

    expect(loadSavedDocument('us_states').baseMap).toBe('us_states');
    expect(loadSavedDocument('us_states').regions).toEqual({});
  });
});