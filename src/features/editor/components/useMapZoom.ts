import { useEffect, useRef, useState } from 'react';
import { select } from 'd3-selection';
import { zoom, zoomIdentity, type ZoomBehavior, type ZoomTransform } from 'd3-zoom';
import { MAP_VIEWBOX_HEIGHT, MAP_VIEWBOX_WIDTH } from '@/geo/useWorldGeometry';

export interface FocusRequest {
  x: number;
  y: number;
  seq: number;
}

export function useMapZoom(
  svgRef: React.RefObject<SVGSVGElement | null>,
  focusRequest: FocusRequest | null,
  allowRegionPan = false,
) {
  const zoomRef = useRef<ZoomBehavior<SVGSVGElement, unknown> | null>(null);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);
  const allowRegionPanRef = useRef(allowRegionPan);
  allowRegionPanRef.current = allowRegionPan;

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const behavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 14])
      .translateExtent([
        [-MAP_VIEWBOX_WIDTH * 0.4, -MAP_VIEWBOX_HEIGHT * 0.4],
        [MAP_VIEWBOX_WIDTH * 1.4, MAP_VIEWBOX_HEIGHT * 1.4],
      ])
      .filter((event: Event) => {
        if (event.type === 'wheel') return true;
        if (event.type === 'dblclick') return false;
        const target = event.target as Element | null;
        const startsOnRegion = target?.hasAttribute('data-iso3') ?? false;
        // The Grab tool pans from anywhere, regions included; otherwise touch starts on the ocean
        // and a touch that starts on a region paints instead.
        if (event.type.startsWith('touch')) return allowRegionPanRef.current || !startsOnRegion;
        const m = event as MouseEvent;
        if (m.button === 1 || m.shiftKey || m.altKey) return true;
        if (m.button !== 0) return false;
        return allowRegionPanRef.current || !startsOnRegion;
      })
      .on('zoom', (event) => setTransform(event.transform));

    zoomRef.current = behavior;
    select(el).call(behavior);
    return () => {
      select(el).on('.zoom', null);
    };
  }, [svgRef]);

  useEffect(() => {
    if (!focusRequest || !svgRef.current || !zoomRef.current) return;
    const k = 5;
    const tx = MAP_VIEWBOX_WIDTH / 2 - focusRequest.x * k;
    const ty = MAP_VIEWBOX_HEIGHT / 2 - focusRequest.y * k;
    select(svgRef.current).call(zoomRef.current.transform, zoomIdentity.translate(tx, ty).scale(k));
  }, [focusRequest, svgRef]);

  const zoomBy = (factor: number) => {
    if (svgRef.current && zoomRef.current) {
      select(svgRef.current).call(zoomRef.current.scaleBy, factor);
    }
  };

  /** Single-pointer / keyboard pan alternative to dragging the map (WCAG 2.5.7). */
  const panBy = (dx: number, dy: number) => {
    if (svgRef.current && zoomRef.current) {
      select(svgRef.current).call(zoomRef.current.translateBy, dx, dy);
    }
  };

  const resetView = () => {
    if (svgRef.current && zoomRef.current) {
      select(svgRef.current).call(zoomRef.current.transform, zoomIdentity);
    }
  };

  return { transform, zoomBy, panBy, resetView };
}
