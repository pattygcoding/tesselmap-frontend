import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Crosshair,
  Minus,
  Plus,
} from 'lucide-react';
import {
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
  type WorldGeometryBundle,
} from '@/geo/useWorldGeometry';
import { layoutLabels } from '@/geo/labelLayout';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';
import { CountryPath, MicrostatePin, RegionLabel } from './RegionElements';
import { MapOverlays } from './MapOverlays';
import { useMapZoom, type FocusRequest } from './useMapZoom';
import { t } from '@/i18n';

interface MapCanvasProps {
  geometry: WorldGeometryBundle;
  focusRequest: FocusRequest | null;
  /** Presentation view: pan/zoom and tooltips only — never paints, erases, or selects. */
  presentation?: boolean;
}

export function MapCanvas({ geometry, focusRequest, presentation = false }: MapCanvasProps) {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const paintingRef = useRef(false);
  const keyboardHintId = useId();
  const [tooltipPos, setTooltipPos] = useState<{ x: number; y: number } | null>(null);
  const activeTool = useMapEditorStore((s) => s.activeTool);

  const { transform, zoomBy, panBy, resetView } = useMapZoom(
    svgRef,
    focusRequest,
    presentation || activeTool === 'grab',
  );

  const title = useMapEditorStore((s) => s.doc.title);
  const backgroundColor = useMapEditorStore((s) => s.doc.display.backgroundColor);
  const showMicrostates = useMapEditorStore((s) => s.doc.display.showMicrostates);
  const showCountryNames = useMapEditorStore((s) => s.doc.display.showCountryNames);
  const brokenParents = new Set(
    geometry.subdivisions
      .map((subdivision) => subdivision.parentIso3)
      .filter((parentIso3): parentIso3 is string => Boolean(parentIso3)),
  );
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
      if (presentation) return;
      if (activeTool === 'paint' || activeTool === 'erase') {
        paintingRef.current = true;
        beginPaintStroke();
      }
      applyToolToRegion(iso3);
    },
    [activeTool, beginPaintStroke, applyToolToRegion, presentation],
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

  /** Keyboard pan/zoom alternative to dragging the canvas (WCAG 2.1.1 and 2.5.7). */
  const onSvgKeyDown = (event: React.KeyboardEvent<SVGSVGElement>) => {
    const step = event.shiftKey ? 160 : 48;
    let handled = true;
    switch (event.key) {
      case 'ArrowLeft':
        panBy(step, 0);
        break;
      case 'ArrowRight':
        panBy(-step, 0);
        break;
      case 'ArrowUp':
        panBy(0, step);
        break;
      case 'ArrowDown':
        panBy(0, -step);
        break;
      case '+':
      case '=':
        zoomBy(1.45);
        break;
      case '-':
      case '_':
        zoomBy(1 / 1.45);
        break;
      case '0':
        resetView();
        break;
      default:
        handled = false;
    }
    if (handled) event.preventDefault();
  };

  return (
    <div
      className="relative flex min-h-0 flex-1 flex-col overflow-hidden select-none"
      style={{ backgroundColor }}
    >
      <span id={keyboardHintId} className="sr-only">
        {t('editor.map.keyboardHint')}
      </span>
      <MapOverlays geometry={geometry} tooltipPos={tooltipPos} presentation={presentation} />

      <svg
        ref={svgRef}
        viewBox={`0 0 ${MAP_VIEWBOX_WIDTH} ${MAP_VIEWBOX_HEIGHT}`}
        className="min-h-0 w-full flex-1 touch-none cursor-grab active:cursor-grabbing"
        role="img"
        tabIndex={0}
        aria-label={title || t('editor.map.canvasAria')}
        aria-describedby={keyboardHintId}
        onKeyDown={onSvgKeyDown}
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
                  d={c.d}
                  staticView={presentation}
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
                  d={s.d}
                  staticView={presentation}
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
                    d={territory.d}
                    staticView={presentation}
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
                  x={pin.x}
                  y={pin.y}
                  zoomScale={transform.k}
                  staticView={presentation}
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

      <div
        className={
          presentation
            ? 'absolute end-4 bottom-4 z-10 flex flex-wrap items-end justify-end gap-1'
            : 'flex shrink-0 flex-wrap items-center justify-between gap-1 border-t border-ink-700 bg-ink-950/95 px-2 py-1 lg:absolute lg:end-4 lg:bottom-4 lg:z-10 lg:items-end lg:justify-end lg:border-0 lg:bg-transparent lg:p-0'
        }
      >
        <div className="flex items-center border border-ink-700 bg-transparent p-0.5 lg:border-ink-600 lg:bg-ink-950/90 lg:p-1 lg:shadow-lg lg:backdrop-blur-md">
          <button
            type="button"
            onClick={() => panBy(96, 0)}
            title={t('editor.map.panLeft')}
            aria-label={t('editor.map.panLeft')}
            className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => panBy(0, 96)}
            title={t('editor.map.panUp')}
            aria-label={t('editor.map.panUp')}
            className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
          >
            <ArrowUp className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => panBy(0, -96)}
            title={t('editor.map.panDown')}
            aria-label={t('editor.map.panDown')}
            className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
          >
            <ArrowDown className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => panBy(-96, 0)}
            title={t('editor.map.panRight')}
            aria-label={t('editor.map.panRight')}
            className="btn btn-ghost h-9 w-9 p-0 lg:h-7 lg:w-7"
          >
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex flex-row items-center gap-1 border border-ink-700 bg-transparent p-0.5 lg:flex-col lg:border-ink-600 lg:bg-ink-950/90 lg:p-1 lg:shadow-lg lg:backdrop-blur-md">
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
    </div>
  );
}
