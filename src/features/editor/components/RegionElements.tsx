import { memo } from 'react';
import { isDarkHex } from '@/features/editor/color/colorUtils';
import { useMapEditorStore } from '@/features/editor/store/useMapEditorStore';

/**
 * Touch and pen pointers are implicitly captured by the element the gesture starts on, so
 * `pointerenter` never fires on the other regions and drag-to-paint stalls on the first one.
 * Mouse pointers retarget normally, so promotion only applies to touch and pen input.
 */
function releaseImplicitPointerCapture(event: React.PointerEvent<SVGElement>): void {
  if (event.pointerType === 'mouse') return;
  const target = event.currentTarget;
  if (target.hasPointerCapture(event.pointerId)) {
    target.releasePointerCapture(event.pointerId);
  }
}

function useRegionFill(iso3: string): string {
  return useMapEditorStore((s) => {
    const assigned = s.doc.regions[iso3];
    if (!assigned) return s.doc.display.unassignedColor;
    const cat = s.doc.legend.find((c) => c.id === assigned.categoryId);
    return cat ? cat.color : s.doc.display.unassignedColor;
  });
}

interface CountryPathProps {
  iso3: string;
  d: string;
  onPointerDown: (iso3: string) => void;
  onPointerEnter: (iso3: string, event: React.PointerEvent<SVGPathElement>) => void;
  onPointerMove: (event: React.PointerEvent<SVGPathElement>) => void;
  onPointerLeave: () => void;
  /** Presentation view: pan through every region and never paint or show selection. */
  staticView?: boolean;
}

/**
 * Memoized single-country SVG path subscribed strictly to its own assignment
 * and resolved fill color, so painting one country re-renders only that path.
 */
export const CountryPath = memo(function CountryPath({
  iso3,
  d,
  onPointerDown,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  staticView = false,
}: CountryPathProps) {
  const fill = useRegionFill(iso3);
  const borderColor = useMapEditorStore((s) => s.doc.display.borderColor);
  const borderWidth = useMapEditorStore((s) => s.doc.display.borderWidth);
  const isSelected = useMapEditorStore((s) => !staticView && s.selectedRegionId === iso3);
  const isGrab = useMapEditorStore((s) => s.activeTool === 'grab');
  const panMode = isGrab || staticView;

  return (
    <path
      d={d}
      fill={fill}
      stroke={isSelected ? '#63C393' : borderColor}
      strokeWidth={isSelected ? Math.max(borderWidth * 2.2, 1.5) : borderWidth}
      strokeLinejoin="round"
      vectorEffect="non-scaling-stroke"
      data-iso3={iso3}
      className={
        panMode
          ? 'cursor-grab active:cursor-grabbing'
          : 'cursor-pointer transition-[filter] duration-75 hover:brightness-110'
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || panMode) return;
        e.stopPropagation();
        releaseImplicitPointerCapture(e);
        onPointerDown(iso3);
      }}
      onPointerEnter={(e) => onPointerEnter(iso3, e)}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    />
  );
});

interface RegionLabelProps {
  iso3: string;
  name: string;
  x: number;
  y: number;
  fontSize: number;
}

/**
 * Region name drawn above the map. The halo keeps it readable on both light and dark fills,
 * and pointer events pass through so clicking a label still paints its region.
 */
export const RegionLabel = memo(function RegionLabel({
  iso3,
  name,
  x,
  y,
  fontSize,
}: RegionLabelProps) {
  const fill = useRegionFill(iso3);
  const dark = isDarkHex(fill);
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      dominantBaseline="central"
      fontSize={fontSize}
      fontWeight={600}
      fill={dark ? '#FFFFFF' : '#07130D'}
      stroke={dark ? 'rgba(7, 19, 13, 0.9)' : 'rgba(255, 255, 255, 0.9)'}
      strokeWidth={1.6}
      strokeLinejoin="round"
      style={{ paintOrder: 'stroke', pointerEvents: 'none' }}
      className="select-none"
    >
      {name}
    </text>
  );
});

interface MicrostatePinProps {
  iso3: string;
  x: number;
  y: number;
  zoomScale: number;
  onPointerDown: (iso3: string) => void;
  onPointerEnter: (iso3: string, event: React.PointerEvent<SVGCircleElement>) => void;
  onPointerMove: (event: React.PointerEvent<SVGCircleElement>) => void;
  onPointerLeave: () => void;
  /** Presentation view: pan through every pin and never paint or show selection. */
  staticView?: boolean;
}

/**
 * Clickable circular callout marker for sovereign microstates & tiny territories.
 * Counter-scales gently against zoom so pins remain easy to click when zoomed
 * out yet don't overwhelm neighbors when zoomed in on Europe or the Caribbean.
 */
export const MicrostatePin = memo(function MicrostatePin({
  iso3,
  x,
  y,
  zoomScale,
  onPointerDown,
  onPointerEnter,
  onPointerMove,
  onPointerLeave,
  staticView = false,
}: MicrostatePinProps) {
  const fill = useMapEditorStore((s) => {
    const assigned = s.doc.regions[iso3];
    if (!assigned) return s.doc.display.unassignedColor;
    const cat = s.doc.legend.find((c) => c.id === assigned.categoryId);
    return cat ? cat.color : s.doc.display.unassignedColor;
  });
  const isPainted = useMapEditorStore((s) => {
    const assigned = s.doc.regions[iso3];
    if (!assigned) return false;
    return s.doc.legend.some((c) => c.id === assigned.categoryId);
  });
  const isSelected = useMapEditorStore((s) => !staticView && s.selectedRegionId === iso3);
  const isGrab = useMapEditorStore((s) => s.activeTool === 'grab');
  const panMode = isGrab || staticView;

  const radius = (isPainted ? 4.4 : 3.3) / Math.pow(zoomScale, 0.72);
  const strokeW = (isSelected ? 2 : 1.15) / Math.pow(zoomScale, 0.72);

  return (
    <circle
      cx={x}
      cy={y}
      r={radius}
      fill={fill}
      stroke={isSelected ? '#63C393' : isPainted ? '#FFFFFF' : '#385C47'}
      strokeWidth={strokeW}
      data-iso3={iso3}
      data-microstate="true"
      className={
        panMode
          ? 'cursor-grab active:cursor-grabbing'
          : 'cursor-pointer transition-[filter] duration-75 hover:brightness-125'
      }
      onPointerDown={(e) => {
        if (e.button !== 0 || panMode) return;
        e.stopPropagation();
        releaseImplicitPointerCapture(e);
        onPointerDown(iso3);
      }}
      onPointerEnter={(e) => onPointerEnter(iso3, e)}
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    />
  );
});
