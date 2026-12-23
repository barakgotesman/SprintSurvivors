import { describe, expect, it } from 'vitest';
import { popIn } from './characterBatch';

describe('popIn', () => {
  it('starts at nothing and ends at full size', () => {
    expect(popIn(0)).toBeCloseTo(0, 6);
    expect(popIn(1)).toBe(1);
    expect(popIn(5)).toBe(1);
  });

  it('overshoots a little on the way', () => {
    let peak = 0;
    for (let p = 0; p <= 1; p += 0.01) {
      peak = Math.max(peak, popIn(p));
    }
    expect(peak).toBeGreaterThan(1);
    expect(peak).toBeLessThan(1.2);
  });

  it('never goes negative, even for a negative start', () => {
    expect(popIn(-1)).toBeGreaterThanOrEqual(0);
  });
});
