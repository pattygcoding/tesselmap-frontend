import { describe, expect, it } from 'vitest';
import { layoutLabels, type LabelCandidate, type LabelLayoutOptions } from '../geo/labelLayout';

function candidate(overrides: Partial<LabelCandidate>): LabelCandidate {
  return { iso3: 'X', name: 'Example', x: 100, y: 100, area: 500, ...overrides };
}

const base: LabelLayoutOptions = {
  transform: { x: 0, y: 0, k: 1 },
  width: 1200,
  height: 640,
  minScreenArea: 80,
};

describe('label layout', () => {
  it('places the largest region first and skips labels that would overlap it', () => {
    const labels = layoutLabels(
      [
        candidate({ iso3: 'big', name: 'Bigland', area: 2000 }),
        candidate({ iso3: 'small', name: 'Smalland', area: 1000 }),
      ],
      base,
    );

    expect(labels.map((label) => label.iso3)).toEqual(['big']);
    expect(labels[0].fontSize).toBe(8);
    expect(labels[0].x).toBe(100);
    expect(labels[0].y).toBe(100);
  });

  it('spreads neighbouring labels apart as the map zooms', () => {
    const candidates = [
      candidate({ iso3: 'a', name: 'Alpha', x: 100, y: 100, area: 1000 }),
      candidate({ iso3: 'b', name: 'Beta', x: 110, y: 100, area: 900 }),
    ];
    expect(layoutLabels(candidates, base).map((label) => label.iso3)).toEqual(['a']);

    const zoomed = layoutLabels(candidates, {
      ...base,
      transform: { x: 0, y: 0, k: 4 },
    });
    expect(zoomed.map((label) => label.iso3)).toEqual(['a', 'b']);
    // Text stays the same on-screen size while positions follow the zoomed geometry.
    expect(zoomed[0].x).toBe(400);
    expect(zoomed[1].x).toBe(440);
    expect(zoomed.every((label) => label.fontSize === 8)).toBe(true);
  });

  it('skips off-screen regions and regions too small on screen', () => {
    expect(layoutLabels([candidate({ x: 4000, y: 4000, area: 10000 })], base)).toEqual([]);

    const tiny = [candidate({ iso3: 'tiny', area: 20 })];
    expect(layoutLabels(tiny, base)).toEqual([]);
    expect(
      layoutLabels(tiny, { ...base, transform: { x: 0, y: 0, k: 4 } }).map((label) => label.iso3),
    ).toEqual(['tiny']);
  });
});