import { hasNonFinite } from '@/lib';
import { describe, expect, it } from 'vitest';
import golden from '../../../tests/fixtures/golden-sim.json';
import { runHeadless } from './headless';
import { GOLDEN_SCENARIO, circlePolicy } from './scenarios';

/** Ticks in the short determinism checks (10 seconds), kept small because Vitest runs sim code slowly. */
const SHORT_TICKS = 600;

describe('golden replay', () => {
  it('matches the recorded state hashes', () => {
    const { seed, ticks, checkpoints, policy } = GOLDEN_SCENARIO;
    const result = runHeadless({ seed, ticks, checkpoints, policy });
    // If this fails after an intended sim change, run `npm run golden:update` and review the diff.
    expect(result.hashes).toEqual(golden.hashes);
    expect(golden.seed).toBe(seed);
  });

  it('gives identical hashes on every run with the same seed and commands', () => {
    const checkpoints = [0, 100, 300, SHORT_TICKS];
    const a = runHeadless({ seed: 77, ticks: SHORT_TICKS, checkpoints, policy: circlePolicy });
    const b = runHeadless({ seed: 77, ticks: SHORT_TICKS, checkpoints, policy: circlePolicy });
    expect(a.hashes).toEqual(b.hashes);
  });

  it('diverges for a different seed', () => {
    const a = runHeadless({ seed: 1, ticks: 300, checkpoints: [300], policy: circlePolicy });
    const b = runHeadless({ seed: 2, ticks: 300, checkpoints: [300], policy: circlePolicy });
    expect(a.hashes[300]).not.toBe(b.hashes[300]);
  });

  it('stays finite', () => {
    const result = runHeadless({ seed: 8, ticks: SHORT_TICKS, policy: circlePolicy });
    const { enemies } = result.sim.world;
    expect(hasNonFinite(enemies.x, enemies.highWater)).toBe(false);
    expect(hasNonFinite(enemies.y, enemies.highWater)).toBe(false);
  });

  it('is lost by a player who never moves (but still answers the Sprint Retro)', () => {
    const result = runHeadless({
      seed: 4,
      ticks: 3000,
      policy: (sim) =>
        sim.world.choices.length > 0
          ? [{ type: 'chooseUpgrade', playerIndex: 0, choiceIndex: 0 }]
          : [],
    });
    expect(result.sim.world.outcome).toBe('lost');
    expect(result.ticksRun).toBeLessThan(3000);
  });
});
