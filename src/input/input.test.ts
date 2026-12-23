import { describe, expect, it } from 'vitest';
import { keyboardVector } from './keyboard';
import { joystickVector } from './touch';
import type { Vec2 } from './touch';

/**
 * Makes an output vector for the tests.
 *
 * @returns A fresh vector.
 */
function out(): Vec2 {
  return { x: 0, y: 0 };
}

describe('joystickVector', () => {
  it('ignores drags inside the dead zone', () => {
    expect(joystickVector(3, 3, 50, 0.2, out())).toEqual({ x: 0, y: 0 });
  });

  it('reaches full strength at the radius', () => {
    const v = joystickVector(50, 0, 50, 0.2, out());
    expect(v.x).toBeCloseTo(1, 6);
    expect(v.y).toBeCloseTo(0, 6);
  });

  it('never exceeds length 1, even past the radius', () => {
    const v = joystickVector(300, 400, 50, 0.1, out());
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(1, 6);
  });

  it('ramps smoothly between the dead zone and the radius', () => {
    const half = joystickVector(30, 0, 50, 0.2, out());
    expect(half.x).toBeCloseTo((30 - 10) / (50 - 10), 6);
  });

  it('keeps its direction', () => {
    const v = joystickVector(-30, 40, 50, 0.1, out());
    expect(v.x).toBeLessThan(0);
    expect(v.y).toBeGreaterThan(0);
    expect(v.y / v.x).toBeCloseTo(-40 / 30, 6);
  });
});

describe('keyboardVector', () => {
  it('maps WASD and arrow keys', () => {
    expect(keyboardVector(new Set(['d']), out())).toEqual({ x: 1, y: 0 });
    expect(keyboardVector(new Set(['arrowleft']), out())).toEqual({ x: -1, y: 0 });
    expect(keyboardVector(new Set(['w']), out())).toEqual({ x: 0, y: -1 });
    expect(keyboardVector(new Set(['arrowdown']), out())).toEqual({ x: 0, y: 1 });
  });

  it('scales diagonals to length 1', () => {
    const v = keyboardVector(new Set(['w', 'd']), out());
    expect(Math.hypot(v.x, v.y)).toBeCloseTo(1, 6);
  });

  it('cancels opposite keys', () => {
    expect(keyboardVector(new Set(['a', 'd']), out())).toEqual({ x: 0, y: 0 });
  });

  it('is still when nothing is held', () => {
    expect(keyboardVector(new Set(), out())).toEqual({ x: 0, y: 0 });
  });
});
