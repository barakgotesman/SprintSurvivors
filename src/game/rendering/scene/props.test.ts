import { describe, expect, it } from 'vitest';
import { forEachProp, propInCell } from './props';

describe('props', () => {
  it('places the same prop in the same cell every time', () => {
    for (let cx = -5; cx <= 5; cx++) {
      for (let cy = -5; cy <= 5; cy++) {
        expect(propInCell(cx, cy)).toEqual(propInCell(cx, cy));
      }
    }
  });

  it('keeps the area around the player start clear', () => {
    forEachProp(-3, 3, -3, 3, (_kind, x, y) => {
      expect(Math.hypot(x, y)).toBeGreaterThanOrEqual(3.75);
    });
  });

  it('fills a large area with a mix of props', () => {
    const kinds = new Set<string>();
    let count = 0;
    forEachProp(-200, 200, -200, 200, (kind) => {
      kinds.add(kind);
      count++;
    });
    expect(count).toBeGreaterThan(100);
    expect(kinds.size).toBe(4);
  });

  it('visits only props near the requested rectangle', () => {
    forEachProp(0, 20, 0, 20, (_kind, x, y) => {
      expect(x).toBeGreaterThan(-25);
      expect(x).toBeLessThan(45);
      expect(y).toBeGreaterThan(-25);
      expect(y).toBeLessThan(45);
    });
  });
});
