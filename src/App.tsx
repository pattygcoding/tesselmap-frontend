import { useAppRoute } from './lib/useAppRoute';
import { MapGalleryPage } from './features/maps/MapGalleryPage';
import { EditorPage } from './features/editor/EditorPage';
import type { BaseMapId } from './lib/contract/mapContract';

const EDITOR_ROUTE_BY_BASE_MAP: Record<BaseMapId, 'world-editor' | 'us-states-editor' | 'europe-editor'> =
  {
    world: 'world-editor',
    us_states: 'us-states-editor',
    europe: 'europe-editor',
  };

export function App() {
  const { route, navigate } = useAppRoute();

  if (route === 'world-editor') {
    return <EditorPage mapType="world" onBackToMaps={() => navigate('maps')} />;
  }

  if (route === 'us-states-editor') {
    return <EditorPage mapType="us_states" onBackToMaps={() => navigate('maps')} />;
  }

  if (route === 'europe-editor') {
    return <EditorPage mapType="europe" onBackToMaps={() => navigate('maps')} />;
  }

  return (
    <MapGalleryPage
      onOpenWorldMap={() => navigate('world-editor')}
      onOpenUsStatesMap={() => navigate('us-states-editor')}
      onOpenEuropeMap={() => navigate('europe-editor')}
      onMapImported={(baseMap) => navigate(EDITOR_ROUTE_BY_BASE_MAP[baseMap])}
    />
  );
}
export default App;


