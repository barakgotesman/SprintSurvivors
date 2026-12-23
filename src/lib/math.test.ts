import { describe, expect, it } from 'vitest';
import { clamp, distSq, hasNonFinite } from './math';

describe('math', () => {
  it('clamps to both bounds', () => {
    expect(clamp(5, 0, 3)).toBe(3);
    expect(clamp(-5, 0, 3)).toBe(0);
    expect(clamp(2, 0, 3)).toBe(2);
  });

  it('computes squared distance', () => {
    expect(distSq(0, 0, 3, 4)).toBe(25);
  });

  it('detects NaN and infinity only inside the checked prefix', () => {
    const a = new Float32Array([1, 2, Number.NaN, 4]);
    expect(hasNonFinite(a, 2)).toBe(false);
    expect(hasNonFinite(a, 3)).toBe(true);
    expect(hasNonFinite(new Float32Array([Infinity]), 1)).toBe(true);
  });
});
