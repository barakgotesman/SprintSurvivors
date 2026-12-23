import { describe, expect, it } from 'vitest';
import { packShelves } from './pack';

describe('packShelves', () => {
  it('places every rectangle inside the atlas without overlap', () => {
    const sizes = [
      { width: 100, height: 80 },
      { width: 60, height: 120 },
      { width: 200, height: 40 },
      { width: 50, height: 50 },
      { width: 90, height: 90 },
    ];
    const padding = 4;
    const placed = packShelves(sizes, 512, padding);
    expect(placed).toHaveLength(sizes.length);
    placed.forEach((p, i) => {
      const s = sizes[i];
      expect(p.x - padding).toBeGreaterThanOrEqual(0);
      expect(p.y - padding).toBeGreaterThanOrEqual(0);
      expect(p.x + (s?.width ?? 0) + padding).toBeLessThanOrEqual(512);
      expect(p.y + (s?.height ?? 0) + padding).toBeLessThanOrEqual(512);
    });
    for (let a = 0; a < placed.length; a++) {
      for (let b = a + 1; b < placed.length; b++) {
        const pa = placed[a];
        const pb = placed[b];
        const sa = sizes[a];
        const sb = sizes[b];
        if (!pa || !pb || !sa || !sb) throw new Error('missing');
        const overlapX = pa.x < pb.x + sb.width && pb.x < pa.x + sa.width;
        const overlapY = pa.y < pb.y + sb.height && pb.y < pa.y + sa.height;
        expect(overlapX && overlapY).toBe(false);
      }
    }
  });

  it('keeps padding between neighbours', () => {
    const placed = packShelves(
      [
        { width: 10, height: 10 },
        { width: 10, height: 10 },
      ],
      100,
      4,
    );
    const [a, b] = placed;
    expect(Math.abs((b?.x ?? 0) - (a?.x ?? 0))).toBeGreaterThanOrEqual(10 + 8);
  });

  it('is deterministic', () => {
    const sizes = Array.from({ length: 20 }, (_, i) => ({
      width: 30 + i,
      height: 20 + (i % 5) * 7,
    }));
    expect(packShelves(sizes, 512, 2)).toEqual(packShelves(sizes, 512, 2));
  });

  it('throws when the sprites do not fit', () => {
    expect(() =>
      packShelves(
        [
          { width: 300, height: 300 },
          { width: 300, height: 300 },
        ],
        400,
        0,
      ),
    ).toThrow();
    expect(() => packShelves([{ width: 500, height: 10 }], 400, 0)).toThrow();
  });
});
