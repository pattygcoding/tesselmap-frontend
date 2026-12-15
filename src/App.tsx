import { useEffect } from 'react';
import { useAppRoute } from './lib/useAppRoute';
import { LandingPage } from './features/landing/LandingPage';
import { MapGalleryPage } from './features/maps/MapGalleryPage';
import { CountyGalleryPage } from './features/maps/CountyGalleryPage';
import { TerritoryGalleryPage } from './features/maps/TerritoryGalleryPage';
import { EditorPage } from './features/editor/EditorPage';
import { useAuthStore } from './features/auth/useAuthStore';
import { isCountyBaseMap, isTerritoryBaseMap } from './geo/usCounties';
import { EDITOR_BASE_MAP_BY_ROUTE, EDITOR_ROUTE_BY_BASE_MAP } from './lib/routes';

export function App() {
  const { route, navigate } = useAppRoute();

  useEffect(() => {
    useAuthStore.getState().initialize();
  }, []);

  if (route === 'landing') {
    return <LandingPage onNavigate={navigate} />;
  }

  const editorBaseMap = EDITOR_BASE_MAP_BY_ROUTE[route];
  if (editorBaseMap) {
    return (
      <EditorPage
        mapType={editorBaseMap}
        onOpenHome={() => navigate('landing')}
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
      onOpenUsCanadaMap={() => navigate('us-canada-editor')}
      onOpenCanadaMap={() => navigate('canada-editor')}
      onOpenBrazilMap={() => navigate('brazil-editor')}
      onOpenArgentinaMap={() => navigate('argentina-editor')}
      onOpenChinaMap={() => navigate('china-editor')}
      onOpenAustraliaMap={() => navigate('australia-editor')}
      onOpenUkMap={() => navigate('uk-editor')}
      onOpenMexicoMap={() => navigate('mexico-editor')}
      onOpenIndiaMap={() => navigate('india-editor')}
      onOpenRussiaMap={() => navigate('russia-editor')}
      onOpenItalyMap={() => navigate('italy-editor')}
      onOpenJapanMap={() => navigate('japan-editor')}
      onOpenSouthAfricaMap={() => navigate('south-africa-editor')}
      onOpenEuropeMap={() => navigate('europe-editor')}
      onOpenSouthAmericaMap={() => navigate('south-america-editor')}
      onOpenNorthAmericaMap={() => navigate('north-america-editor')}
      onOpenCaribbeanMap={() => navigate('caribbean-editor')}
      onOpenAfricaMap={() => navigate('africa-editor')}
      onOpenAsiaMap={() => navigate('asia-editor')}
      onOpenMiddleEastMap={() => navigate('middle-east-editor')}
      onOpenOceaniaMap={() => navigate('oceania-editor')}
      onOpenCounties={() => navigate('counties-gallery')}
      onOpenTerritories={() => navigate('territories-gallery')}
      onMapImported={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
    />
  );
}
export default App;


