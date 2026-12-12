import { useAppRoute } from './lib/useAppRoute';
import { MapGalleryPage } from './features/maps/MapGalleryPage';
import { EditorPage } from './features/editor/EditorPage';

export function App() {
  const { route, navigate } = useAppRoute();

  if (route === 'world-editor') {
    return <EditorPage mapType="world" onBackToMaps={() => navigate('maps')} />;
  }

  if (route === 'us-states-editor') {
    return <EditorPage mapType="us_states" onBackToMaps={() => navigate('maps')} />;
  }

  return (
    <MapGalleryPage
      onOpenWorldMap={() => navigate('world-editor')}
      onOpenUsStatesMap={() => navigate('us-states-editor')}
    />
  );
}
export default App;


