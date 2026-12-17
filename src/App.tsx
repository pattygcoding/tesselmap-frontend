import { useEffect } from 'react';
import { useAppRoute } from './lib/useAppRoute';
import type { AppRoute } from './lib/routes';
import { LandingPage } from './features/landing/LandingPage';
import { MapGalleryPage } from './features/maps/MapGalleryPage';
import { CountyGalleryPage } from './features/maps/CountyGalleryPage';
import { TerritoryGalleryPage } from './features/maps/TerritoryGalleryPage';
import { EditorPage } from './features/editor/EditorPage';
import { SavedMapsPage } from './features/savedMaps/SavedMapsPage';
import { AuthDialogHost } from './features/auth/AuthDialogHost';
import { useAuthStore } from './features/auth/useAuthStore';
import { usePricingStore } from './features/billing/usePricingStore';
import { isCountyBaseMap, isTerritoryBaseMap } from './geo/usCounties';
import { EDITOR_BASE_MAP_BY_ROUTE, EDITOR_ROUTE_BY_BASE_MAP } from './lib/routes';

export function App() {
  const { route, navigate } = useAppRoute();

  useEffect(() => {
    useAuthStore.getState().initialize();
    usePricingStore.getState().initialize();
  }, []);

  return (
    <>
      {renderRoute(route, navigate)}
      <AuthDialogHost />
    </>
  );
}

/** Route switch kept separate so the app-level auth dialog host can sit above every page. */
function renderRoute(route: AppRoute, navigate: (route: AppRoute) => void) {
  if (route === 'landing') {
    return <LandingPage onNavigate={navigate} />;
  }

  if (route === 'saved-maps') {
    return (
      <SavedMapsPage
        onOpenHome={() => navigate('landing')}
        onBackToMaps={() => navigate('maps')}
        onOpenSavedMap={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
      />
    );
  }

  const editorBaseMap = EDITOR_BASE_MAP_BY_ROUTE[route];
  if (editorBaseMap) {
    return (
      <EditorPage
        mapType={editorBaseMap}
        onOpenHome={() => navigate('landing')}
        onOpenSavedMaps={() => navigate('saved-maps')}
        onBackToMaps={() =>
          navigate(
            isTerritoryBaseMap(editorBaseMap)
              ? 'territories-gallery'
              : isCountyBaseMap(editorBaseMap)
                ? 'counties-gallery'
                : 'maps',
          )
        }
      />
    );
  }

  if (route === 'counties-gallery') {
    return (
      <CountyGalleryPage
        onOpenHome={() => navigate('landing')}
        onBackToMaps={() => navigate('maps')}
        onOpenCountyMap={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
        onMapImported={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
      />
    );
  }

  if (route === 'territories-gallery') {
    return (
      <TerritoryGalleryPage
        onOpenHome={() => navigate('landing')}
        onBackToMaps={() => navigate('maps')}
        onOpenTerritoryMap={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
        onMapImported={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
      />
    );
  }

  return (
    <MapGalleryPage
      onOpenHome={() => navigate('landing')}
      onOpenWorldMap={() => navigate('world-editor')}
      onOpenUsStatesMap={() => navigate('us-states-editor')}
      onOpenUsHistoryMap={() => navigate('us-history-editor')}
      onOpenUsCanadaMap={() => navigate('us-canada-editor')}
      onOpenCanadaMap={() => navigate('canada-editor')}
      onOpenBahamasMap={() => navigate('bahamas-editor')}
      onOpenBrazilMap={() => navigate('brazil-editor')}
      onOpenChileMap={() => navigate('chile-editor')}
      onOpenColombiaMap={() => navigate('colombia-editor')}
      onOpenArgentinaMap={() => navigate('argentina-editor')}
      onOpenChinaMap={() => navigate('china-editor')}
      onOpenAustraliaMap={() => navigate('australia-editor')}
      onOpenUkMap={() => navigate('uk-editor')}
      onOpenUkraineMap={() => navigate('ukraine-editor')}
      onOpenMexicoMap={() => navigate('mexico-editor')}
      onOpenIndiaMap={() => navigate('india-editor')}
      onOpenIndonesiaMap={() => navigate('indonesia-editor')}
      onOpenRussiaMap={() => navigate('russia-editor')}
      onOpenFranceMap={() => navigate('france-editor')}
      onOpenGermanyMap={() => navigate('germany-editor')}
      onOpenItalyMap={() => navigate('italy-editor')}
      onOpenJapanMap={() => navigate('japan-editor')}
      onOpenSpainMap={() => navigate('spain-editor')}
      onOpenSouthAfricaMap={() => navigate('south-africa-editor')}
      onOpenEgyptMap={() => navigate('egypt-editor')}
      onOpenEuropeMap={() => navigate('europe-editor')}
      onOpenSouthAmericaMap={() => navigate('south-america-editor')}
      onOpenNorthAmericaMap={() => navigate('north-america-editor')}
      onOpenCaribbeanMap={() => navigate('caribbean-editor')}
      onOpenAfricaMap={() => navigate('africa-editor')}
      onOpenAsiaMap={() => navigate('asia-editor')}
      onOpenBangladeshMap={() => navigate('bangladesh-editor')}
      onOpenMiddleEastMap={() => navigate('middle-east-editor')}
      onOpenKyrgyzstanMap={() => navigate('kyrgyzstan-editor')}
      onOpenPakistanMap={() => navigate('pakistan-editor')}
      onOpenNorthKoreaMap={() => navigate('north-korea-editor')}
      onOpenTurkeyMap={() => navigate('turkey-editor')}
      onOpenNorwayMap={() => navigate('norway-editor')}
      onOpenSwedenMap={() => navigate('sweden-editor')}
      onOpenNetherlandsMap={() => navigate('netherlands-editor')}
      onOpenNewZealandMap={() => navigate('new-zealand-editor')}
      onOpenPolandMap={() => navigate('poland-editor')}
      onOpenSouthKoreaMap={() => navigate('south-korea-editor')}
      onOpenOceaniaMap={() => navigate('oceania-editor')}
      onOpenCounties={() => navigate('counties-gallery')}
      onOpenTerritories={() => navigate('territories-gallery')}
      onOpenSavedMaps={() => navigate('saved-maps')}
      onMapImported={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
    />
  );
}
export default App;


