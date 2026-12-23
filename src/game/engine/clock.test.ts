import { describe, expect, it } from 'vitest';
import { FixedStepClock } from './clock';

const STEP = 1 / 60;

describe('FixedStepClock', () => {
  it('runs one step per step-length of real time', () => {
    const clock = new FixedStepClock(STEP, 5, 0.25);
    expect(clock.advance(STEP)).toBe(1);
    expect(clock.advance(STEP)).toBe(1);
  });

  it('runs no step when the frame is shorter than a step, and carries the remainder', () => {
    const clock = new FixedStepClock(STEP, 5, 0.25);
    expect(clock.advance(STEP * 0.4)).toBe(0);
    expect(clock.alpha).toBeCloseTo(0.4, 6);
    expect(clock.advance(STEP * 0.7)).toBe(1);
    expect(clock.alpha).toBeCloseTo(0.1, 6);
  });

  it('catches up on a slow frame, for example a 30 fps phone', () => {
    const clock = new FixedStepClock(STEP, 5, 0.25);
    expect(clock.advance(STEP * 2)).toBe(2);
  });

  it('caps the steps per frame and drops the backlog', () => {
    // Powers of two keep the arithmetic exact: step 0.25 s, frame 1.125 s, at most 3 steps.
    const clock = new FixedStepClock(0.25, 3, 10);
    expect(clock.advance(1.125)).toBe(3);
    expect(clock.alpha).toBe(0.5);
    expect(clock.advance(0.125)).toBe(1);
  });

  it('keeps alpha below 1 after dropping a backlog', () => {
    const clock = new FixedStepClock(STEP, 2, 10);
    clock.advance(5);
    expect(clock.alpha).toBeLessThan(1);
  });

  it('clamps very long gaps such as a hidden tab', () => {
    const clock = new FixedStepClock(STEP, 100, 0.1);
    expect(clock.advance(30)).toBe(Math.floor(0.1 / STEP));
  });

  it('ignores negative frame times', () => {
    const clock = new FixedStepClock(STEP, 5, 0.25);
    expect(clock.advance(-1)).toBe(0);
  });

  it('forgets leftover time on reset', () => {
    const clock = new FixedStepClock(STEP, 5, 0.25);
    clock.advance(STEP * 0.9);
    clock.reset();
    expect(clock.alpha).toBe(0);
  });
});
