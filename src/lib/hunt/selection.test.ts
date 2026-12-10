import { describe, expect, it } from 'vitest';
import { extendHuntPath, huntTileAt } from './selection';

const tiles = Array.from({ length: 16 }, (_, index) => ({ index, left: index % 4 * 57, top: Math.floor(index / 4) * 57, width: 50, height: 50 }));
describe('Ordjakt drag selection', () => {
  it('ignores a side tile corner during an imprecise diagonal', () => {
    expect(huntTileAt(59, 48, tiles, true)).toBeNull();
    expect(huntTileAt(80, 80, tiles, true)).toBe(5);
    expect(extendHuntPath([0], 5)).toEqual([0, 5]);
  });
  it('allows starting at a tile edge', () => {
    expect(huntTileAt(1, 1, tiles, false)).toBe(0);
  });
  it('allows all four diagonal directions', () => {
    for (const tile of [0, 2, 8, 10]) expect(extendHuntPath([5], tile)).toEqual([5, tile]);
  });
  it('rejects skipped tiles and reusing earlier tiles', () => {
    expect(extendHuntPath([0], 10)).toEqual([0]);
    expect(extendHuntPath([0, 1, 5], 0)).toEqual([0, 1, 5]);
  });
  it('backs up one step when retracing the path', () => {
    expect(extendHuntPath([0, 5, 10], 5)).toEqual([0, 5]);
  });
});