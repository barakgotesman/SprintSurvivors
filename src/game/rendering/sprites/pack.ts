/** Width and height of one rectangle to place, in pixels. */
export interface Size {
  readonly width: number;
  readonly height: number;
}

/** Top-left corner where a rectangle was placed, in pixels. */
export interface Placement {
  readonly x: number;
  readonly y: number;
}

/**
 * Packs rectangles into a square atlas with simple shelves: tallest first, left to right, a new
 * row when the current one is full. Every rectangle gets `padding` empty pixels on each side so
 * texture filtering and mipmaps never bleed one sprite into its neighbour.
 *
 * @param sizes - Rectangles to place.
 * @param atlasSize - Side length of the square atlas in pixels.
 * @param padding - Empty pixels kept around every rectangle.
 * @returns A placement for each input rectangle, in the same order as `sizes`.
 * @throws {Error} When the rectangles do not fit in the atlas.
 */
export function packShelves(
  sizes: readonly Size[],
  atlasSize: number,
  padding: number,
): Placement[] {
  const order = sizes
    .map((_, index) => index)
    .sort((a, b) => (sizes[b]?.height ?? 0) - (sizes[a]?.height ?? 0) || a - b);
  const placements: Placement[] = new Array<Placement>(sizes.length);
  let x = 0;
  let y = 0;
  let rowHeight = 0;
  for (const index of order) {
    const size = sizes[index];
    if (!size) {
      continue;
    }
    const w = size.width + padding * 2;
    const h = size.height + padding * 2;
    if (w > atlasSize) {
      throw new Error(`Sprite ${String(index)} is wider than the atlas`);
    }
    if (x + w > atlasSize) {
      x = 0;
      y += rowHeight;
      rowHeight = 0;
    }
    if (y + h > atlasSize) {
      throw new Error(
        'Sprites do not fit in the atlas: raise the atlas size or lower the bake scale',
      );
    }
    placements[index] = { x: x + padding, y: y + padding };
    x += w;
    rowHeight = Math.max(rowHeight, h);
  }
  return placements;
}
