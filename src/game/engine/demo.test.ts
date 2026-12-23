import { describe, expect, it } from 'vitest';
import { demoDirection } from './demo';

describe('demoDirection', () => {
  it('always returns a unit vector', () => {
    const out = { x: 0, y: 0 };
    for (let tick = 0; tick < 5000; tick += 37) {
      demoDirection(tick, out);
      expect(Math.hypot(out.x, out.y)).toBeCloseTo(1, 6);
    }
  });

  it('keeps changing direction so the camera sweeps across the room', () => {
    const a = demoDirection(0, { x: 0, y: 0 });
    const b = demoDirection(900, { x: 0, y: 0 });
    expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(0.2);
  });

  it('is repeatable', () => {
    expect(demoDirection(1234, { x: 0, y: 0 })).toEqual(demoDirection(1234, { x: 0, y: 0 }));
  });
});
