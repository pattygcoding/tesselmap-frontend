import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Crosshair, Minus, Plus } from 'lucide-react';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  type WorldGeometryBundle,
} from '../../../geo/useWorldGeometry';
import { layoutLabels } from '../../../geo/labelLayout';
import { useMapEditorStore } from '../store/useMapEditorStore';
import { CountryPath, MicrostatePin, RegionLabel } from './RegionElements';
import { MapOverlays } from './MapOverlays';
import { useMapZoom, type FocusRequest } from './useMapZoom';
import { t } from '../../../i18n';

interface MapCanvasProps {
  geometry: WorldGeometryBundle;
  focusRequest: FocusRequest | null;
}

export function MapCanvas({ geometry, focusRequest }: MapCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const paintingRef = useRef(false);
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);

  const { transform, zoomBy, resetView } = useMapZoom(svgRef, focusRequest);

  const title = useMapEditorStore((s) => s.doc.title);
  const backgroundColor = useMapEditorStore((s) => s.doc.display.backgroundColor);
  const showMicrostates = useMapEditorStore((s) => s.doc.display.showMicrostates);
  const showCountryNames = useMapEditorStore((s) => s.doc.display.showCountryNames);
  const brokenParents = new Set(
    geometry.subdivisions
      .map((subdivision) => subdivision.parentIso3)
      .filter((parentIso3): parentIso3 is string => Boolean(parentIso3)),
  );
  const activeTool = useMapEditorStore((s) => s.activeTool);
  const beginPaintStroke = useMapEditorStore((s) => s.beginPaintStroke);
  const applyToolToRegion = useMapEditorStore((s) => s.applyToolToRegion);
  const endPaintStroke = useMapEditorStore((s) => s.endPaintStroke);
  const setHoveredRegionId = useMapEditorStore((s) => s.setHoveredRegionId);

  useEffect(() => {
    const finish = () => {
      if (paintingRef.current) {
        paintingRef.current = false;
        endPaintStroke();
      }
    };
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
    return () => {
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
    };
  }, [endPaintStroke]);

  const onDown = useCallback(
    (iso3: string) => {
      if (activeTool !== 'inspect') {
        paintingRef.current = true;
        beginPaintStroke();
      }
      applyToolToRegion(iso3);
    },
    [activeTool, beginPaintStroke, applyToolToRegion],
  );

  const onEnter = useCallback(
    (iso3: string, event: React.PointerEvent<SVGElement>) => {
      setHoveredRegionId(iso3);
      setTooltipPos({ x: event.clientX, y: event.clientY });
      if (paintingRef.current && event.buttons === 1) applyToolToRegion(iso3);
    },
    [setHoveredRegionId, applyToolToRegion],
  );

  const onMove = useCallback((event: React.PointerEvent<SVGElement>) => {
    setTooltipPos({ x: event.clientX, y: event.clientY });
  }, []);

  const onLeave = useCallback(() => {
    setHoveredRegionId(null);
    setTooltipPos(null);
  }, [setHoveredRegionId]);

  /**
   * Hit-test fallback for touch/pen drags. Even after releasing implicit pointer capture, some
   * browsers do not retarget `pointerenter` while a finger or pen moves, which would stop
   * drag-painting at the first region. Overlays either set pointer-events: none or carry no
   * data-iso3, so the closest paint target under the pointer is the region being dragged over.
   */
  const paintAtPointer = useCallback(
    (clientX: number, clientY: number) => {
      if (!paintingRef.current) return;
      const region = document.elementFromPoint(clientX, clientY)?.closest('[data-iso3]');
      const iso3 = region?.getAttribute('data-iso3');
      if (iso3) applyToolToRegion(iso3);
    },
    [applyToolToRegion],
  );

  const placedLabels = useMemo(() => {
    if (!showCountryNames) return [];
    return layoutLabels(geometry.labelCandidates, {
      transform: { x: transform.x, y: transform.y, k: transform.k },
      width: MAP_VIEWBOX_WIDTH,
      height: MAP_VIEWBOX_HEIGHT,
    });
  }, [showCountryNames, geometry.labelCandidates, transform]);

  return (
    <div className="relative flex-1 overflow-hidden select-none" style={{ backgroundColor }}>
      <MapOverlays geometry={geometry} tooltipPos={tooltipPos} />

      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
        className="h-full w-full touch-none cursor-grab active:cursor-grabbing"
        role="img"
        aria-label={title || t('editor.map.canvasAria')}
        onPointerMove={(event) => paintAtPointer(event.clientX, event.clientY)}
      >
        <g transform={transform.toString()}>
          <g id="world-countries">
            {geometry.countries
              .filter((c) => !brokenParents.has(c.iso3))
              .map((c) => (
                <CountryPath
                  key={c.iso3}
                  iso3={c.iso3}
                  name={c.name}
                  d={c.d}
                  onPointerDown={onDown}
                  onPointerEnter={onEnter}
                  onPointerMove={onMove}
                  onPointerLeave={onLeave}
                />
              ))}
          </g>
          {geometry.subdivisions.length > 0 && (
            <g id="subdivisions">
              {geometry.subdivisions.map((s) => (
                <CountryPath
                  key={s.iso3}
                  iso3={s.iso3}
                  name={s.name}
                  d={s.d}
                  onPointerDown={onDown}
                  onPointerEnter={onEnter}
                  onPointerMove={onMove}
                  onPointerLeave={onLeave}
                />
              ))}
            </g>
          )}
          {geometry.territories.length > 0 && (
            <g id="us-territories">
              {geometry.territories.map((territory) => (
                <g key={territory.code}>
                  <rect
                    x={territory.frame.x}
                    y={territory.frame.y}
                    width={territory.frame.width}
                    height={territory.frame.height}
                    rx={0}
                    fill="none"
                    stroke="#385C47"
                    strokeWidth={1}
                    strokeDasharray="4 4"
                    pointerEvents="none"
                  />
                  <text
                    x={territory.frame.x + territory.frame.width / 2}
                    y={territory.frame.y + 15}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    fill="#B9B5A9"
                    pointerEvents="none"
                  >
                    {territory.name}
                  </text>
                  <CountryPath
                    iso3={territory.code}
                    name={territory.name}
                    d={territory.d}
                    onPointerDown={onDown}
                    onPointerEnter={onEnter}
                    onPointerMove={onMove}
                    onPointerLeave={onLeave}
                  />
                </g>
              ))}
            </g>
          )}
          {showMicrostates && (
            <g id="world-microstates">
              {geometry.microstatePins.map((pin) => (
                <MicrostatePin
                  key={pin.iso3}
                  iso3={pin.iso3}
                  name={pin.name}
                  x={pin.x}
                  y={pin.y}
                  zoomScale={transform.k}
                  onPointerDown={onDown}
                  onPointerEnter={onEnter}
                  onPointerMove={onMove}
                  onPointerLeave={onLeave}
                />
              ))}
            </g>
          )}
        </g>
        {placedLabels.length > 0 && (
          <g id="country-labels">
            {placedLabels.map((label) => (
              <RegionLabel
                key={label.iso3}
                iso3={label.iso3}
                name={label.name}
                x={label.x}
                y={label.y}
                fontSize={label.fontSize}
              />
            ))}
          </g>
        )}
      </svg>

      <div className="absolute end-4 bottom-4 z-10 flex flex-col gap-1 border border-ink-600 bg-ink-950/90 p-1 shadow-lg backdrop-blur-md">
        <button
          type="button"
          onClick={() => zoomBy(1.45)}
          title={t('editor.map.zoomIn')}
          aria-label={t('editor.map.zoomIn')}
          className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => zoomBy(1 / 1.45)}
          title={t('editor.map.zoomOut')}
          aria-label={t('editor.map.zoomOut')}
          className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
        >
          <Minus className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={resetView}
          title={t('editor.map.resetView')}
          aria-label={t('editor.map.resetView')}
          className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
        >
          <Crosshair className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
