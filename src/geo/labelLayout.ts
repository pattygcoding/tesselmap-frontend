export interface LabelCandidate {
  iso3: string;
  name: string;
  /** Anchor in map viewBox coordinates: centroid of the region's largest polygon part. */
  x: number;
  y: number;
  /** Projected area of that part, in square map units at zoom 1. */
  area: number;
}

export interface PlacedLabel {
  iso3: string;
  name: string;
  /** Screen-space position in map viewBox coordinates for the current zoom/pan. */
  x: number;
  y: number;
  fontSize: number;
}

export interface LabelTransform {
  x: number;
  y: number;
  k: number;
}

export interface LabelLayoutOptions {
  transform: LabelTransform;
  width: number;
  height: number;
  /** On-screen font size in map units; label text does not scale with the map. */
  fontSize?: number;
  /** Regions only earn a label once their projected area reaches this on-screen size. */
  minScreenArea?: number;
  padding?: number;
  charWidthFactor?: number;
  maxLabels?: number;
}

interface Rect {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Places region names greedily, largest region first, skipping labels that would overlap an
 * already-placed one. Positions are computed in screen space for the current zoom, so labels
 * stay a constant size and spread apart as the user zooms in. Off-screen regions are skipped.
 */
export function layoutLabels(
  candidates: readonly LabelCandidate[],
  options: LabelLayoutOptions,
): PlacedLabel[] {
  const {
    transform,
    width,
    height,
    fontSize = 8,
    minScreenArea = 80,
    padding = 1.5,
    charWidthFactor = 0.52,
    maxLabels = 140,
  } = options;
  const k = Math.max(0.0001, transform.k);
  const sorted = [...candidates].sort((a, b) => b.area - a.area);
  const placed: PlacedLabel[] = [];
  const rects: Rect[] = [];

  for (const candidate of sorted) {
    if (placed.length >= maxLabels) break;
    if (candidate.area * k * k < minScreenArea) continue;

    const x = candidate.x * k + transform.x;
    const y = candidate.y * k + transform.y;
    if (x < 0 || x > width || y < 0 || y > height) continue;

    const textWidth = candidate.name.length * fontSize * charWidthFactor + padding * 2;
    const textHeight = fontSize * 1.15 + padding * 2;
    const rect: Rect = {
      left: x - textWidth / 2,
      right: x + textWidth / 2,
      top: y - textHeight / 2,
      bottom: y + textHeight / 2,
    };
    const overlaps = rects.some(
      (other) =>
        rect.left < other.right &&
        rect.right > other.left &&
        rect.top < other.bottom &&
        rect.bottom > other.top,
    );
    if (overlaps) continue;

    rects.push(rect);
    placed.push({ iso3: candidate.iso3, name: candidate.name, x, y, fontSize });
  }

  return placed;
}