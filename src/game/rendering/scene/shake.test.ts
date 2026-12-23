import { describe, expect, it } from 'vitest';
import { decayShake, shakeOffset } from './shake';

describe('decayShake', () => {
  it('fades toward zero and then stops', () => {
    let amplitude = 0.5;
    for (let i = 0; i < 10; i++) {
      const next = decayShake(amplitude, 1 / 60);
      expect(next).toBeLessThan(amplitude);
      amplitude = next;
    }
    expect(decayShake(0.0005, 1 / 60)).toBe(0);
    expect(decayShake(0, 1 / 60)).toBe(0);
  });
});

describe('shakeOffset', () => {
  it('never moves further than the amplitude', () => {
    const out = { x: 0, y: 0 };
    for (let t = 0; t < 5; t += 0.013) {
      shakeOffset(0.3, t, out);
      expect(Math.abs(out.x)).toBeLessThanOrEqual(0.3);
      expect(Math.abs(out.y)).toBeLessThanOrEqual(0.3);
    }
  });

  it('is still at zero amplitude', () => {
    const out = shakeOffset(0, 3, { x: 1, y: 1 });
    expect(Math.abs(out.x)).toBe(0);
    expect(Math.abs(out.y)).toBe(0);
  });
});
