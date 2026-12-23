import type { PropKind } from '../sprites';

/** Side of the grid cell that holds at most one prop, in world units. */
const CELL_SIZE = 11;
/** Props stay this far inside their cell so neighbours never overlap. */
const CELL_MARGIN = 1.7;
/** Range of the offset inside the cell, in world units. */
const CELL_SPAN = 6.6;
/** No props this close to the origin, where the player starts. */
const CLEAR_RADIUS = 3.75;
/** Large primes that scatter cells (same trick as the spatial hash). */
const PRIME_X = 73856093;
const PRIME_Y = 19349663;
const PRIME_SALT = 83492791;
const KINDS_PER_HASH = 8;
const OFFSET_RANGE = 160;
const SHIFT_X = 3;
const SHIFT_Y = 9;

/** Receives each prop that is in view. */
export type PropVisitor = (kind: PropKind, x: number, y: number) => void;

/**
 * Decides which prop (if any) sits in a grid cell. The choice comes from a hash of the cell's
 * coordinates, so the room has the same furniture in the same places every time without any
 * stored map.
 *
 * @param cx - Cell x index.
 * @param cy - Cell y index.
 * @param salt - Varies the layout (zero gives the original one).
 * @returns The prop kind and its position, or undefined for an empty cell.
 */
export function propInCell(
  cx: number,
  cy: number,
  salt = 0,
): { kind: PropKind; x: number; y: number } | undefined {
  // The salt (the stage number) rearranges the furniture so every room looks different.
  const h = (Math.imul(cx, PRIME_X) ^ Math.imul(cy, PRIME_Y) ^ Math.imul(salt, PRIME_SALT)) >>> 0;
  const slot = h % KINDS_PER_HASH;
  let kind: PropKind | undefined;
  if (slot <= 2) {
    kind = 'desk';
  } else if (slot <= 4) {
    kind = 'plant';
  } else if (slot === 5) {
    kind = 'printer';
  } else if (slot === 6) {
    kind = 'cooler';
  }
  if (!kind) {
    return undefined;
  }
  const x =
    cx * CELL_SIZE + CELL_MARGIN + (((h >> SHIFT_X) % OFFSET_RANGE) / OFFSET_RANGE) * CELL_SPAN;
  const y =
    cy * CELL_SIZE + CELL_MARGIN + (((h >> SHIFT_Y) % OFFSET_RANGE) / OFFSET_RANGE) * CELL_SPAN;
  if (Math.hypot(x, y) < CLEAR_RADIUS) {
    return undefined;
  }
  return { kind, x, y };
}

/**
 * Calls `visit` for every prop whose cell overlaps a rectangle of the world.
 *
 * @param minX - Left edge of the rectangle.
 * @param maxX - Right edge.
 * @param minY - Top edge.
 * @param maxY - Bottom edge.
 * @param visit - Receives each prop.
 * @param salt - Varies the layout (the stage number).
 */
export function forEachProp(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
  visit: PropVisitor,
  salt = 0,
): void {
  // One extra cell on every side: a prop's sprite is bigger than its anchor point.
  const x0 = Math.floor(minX / CELL_SIZE) - 1;
  const x1 = Math.floor(maxX / CELL_SIZE) + 1;
  const y0 = Math.floor(minY / CELL_SIZE) - 1;
  const y1 = Math.floor(maxY / CELL_SIZE) + 1;
  for (let cy = y0; cy <= y1; cy++) {
    for (let cx = x0; cx <= x1; cx++) {
      const prop = propInCell(cx, cy, salt);
      if (prop) {
        visit(prop.kind, prop.x, prop.y);
      }
    }
  }
}
