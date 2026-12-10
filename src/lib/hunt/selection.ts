import { adjacent } from './engine';

export type HuntTileBounds = { index: number; left: number; top: number; width: number; height: number };

/** Ignore tile corners while dragging, so a diagonal does not pick a side neighbour by accident. */
export function huntTileAt(x: number, y: number, tiles: HuntTileBounds[], dragging: boolean): number | null {
  for (const tile of tiles) {
    const inset = dragging ? 0.16 : 0;
    if (x >= tile.left + tile.width * inset && x <= tile.left + tile.width * (1 - inset)
      && y >= tile.top + tile.height * inset && y <= tile.top + tile.height * (1 - inset)) return tile.index;
  }
  return null;
}

export function extendHuntPath(path: number[], tile: number): number[] {
  if (path.includes(tile)) return path.length > 1 && path[path.length - 2] === tile ? path.slice(0, -1) : path;
  const last = path[path.length - 1];
  if (last !== undefined && !adjacent(last, tile)) return path;
  return [...path, tile];
}