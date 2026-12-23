import { describe, expect, it } from 'vitest';
import { posePart } from './rig';
import type { Motion, PartDef, PartPose } from './rig';

/**
 * A do-nothing painter for test parts.
 */
function noPaint(): void {
  // Intentionally empty: the pose maths never paints.
}

const leg: PartDef = {
  key: 'leg',
  w: 12,
  h: 20,
  pivotX: 0,
  pivotY: -9,
  x: 3,
  y: -12,
  swing: 0.5,
  phase: 0,
  bob: 2,
  wobble: 0,
  paint: noPaint,
};

const still: Motion = { phase: 0, walk: 0, clock: 0, pester: 0 };

/**
 * A fresh pose to write into.
 *
 * @returns An empty pose.
 */
function pose(): PartPose {
  return { x: 0, y: 0, rotation: 0, stretch: 1 };
}

describe('posePart', () => {
  it('leaves a standing character where it was drawn', () => {
    const p = posePart(leg, still, pose());
    // Centre sits 9 units below the hip, straight down.
    expect(p.x).toBeCloseTo(3, 6);
    expect(p.y).toBeCloseTo(-12 + 9, 6);
    expect(p.rotation).toBe(0);
    expect(p.stretch).toBe(1);
  });

  it('swings the part around its joint while walking', () => {
    const walking: Motion = { phase: Math.PI / 2, walk: 1, clock: 0, pester: 0 };
    const p = posePart(leg, walking, pose());
    expect(p.rotation).toBeCloseTo(0.5, 6);
    // Swinging moves the foot sideways but keeps it the same distance from the hip.
    const dx = p.x - leg.x;
    const dy = p.y - (leg.y - Math.abs(Math.sin(walking.phase)) * leg.bob);
    expect(Math.hypot(dx, dy)).toBeCloseTo(9, 6);
    expect(Math.abs(dx)).toBeGreaterThan(1);
  });

  it('swings the opposite part the other way', () => {
    const walking: Motion = { phase: Math.PI / 2, walk: 1, clock: 0, pester: 0 };
    const other = posePart({ ...leg, phase: 1 }, walking, pose());
    expect(other.rotation).toBeCloseTo(-0.5, 6);
  });

  it('does not swing when the character stands still', () => {
    const p = posePart(leg, { phase: 1.3, walk: 0, clock: 0, pester: 0 }, pose());
    expect(p.rotation).toBe(0);
  });

  it('bobs the body up on each step', () => {
    const torso: PartDef = { ...leg, key: 'torso', swing: 0, bob: 3, pivotY: 0 };
    const mid = posePart(torso, { phase: Math.PI / 2, walk: 1, clock: 0, pester: 0 }, pose());
    const low = posePart(torso, { phase: 0, walk: 1, clock: 0, pester: 0 }, pose());
    expect(mid.y).toBeLessThan(low.y);
    expect(low.y - mid.y).toBeCloseTo(3, 6);
  });

  it('flaps a wobbling part, and faster while pestering', () => {
    const card: PartDef = { ...leg, key: 'card', swing: 0, bob: 0, wobble: 0.2 };
    let calm = 0;
    let angry = 0;
    for (let t = 0; t < 2; t += 0.01) {
      calm = Math.max(calm, Math.abs(posePart(card, { ...still, clock: t }, pose()).rotation));
      angry = Math.max(
        angry,
        Math.abs(posePart(card, { ...still, clock: t, pester: 1 }, pose()).rotation),
      );
    }
    expect(calm).toBeGreaterThan(0);
    expect(angry).toBeGreaterThan(calm);
  });
});
