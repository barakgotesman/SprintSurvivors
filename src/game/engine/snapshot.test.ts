import { RUN_SECONDS } from '@/game/content';
import { createSim } from '@/game/sim';
import { describe, expect, it } from 'vitest';
import { buildSnapshot, buildSummary } from './snapshot';

describe('buildSnapshot', () => {
  it('copies what the HUD needs from a fresh run', () => {
    const { world } = createSim({ seed: 5 });
    const snapshot = buildSnapshot(world, 0, false);
    expect(snapshot.timeLeft).toBe(RUN_SECONDS);
    expect(snapshot.hp).toBe(snapshot.maxHp);
    expect(snapshot.level).toBe(1);
    expect(snapshot.xp).toBe(0);
    expect(snapshot.xpToNext).toBeGreaterThan(0);
    expect(snapshot.outcome).toBe('running');
    expect(snapshot.weapons).toEqual([{ id: 'laptop', level: 1 }]);
    expect(snapshot.paused).toBe(false);
  });

  it('reports the time left, never below zero', () => {
    const { world } = createSim({ seed: 5 });
    world.time = RUN_SECONDS + 5;
    expect(buildSnapshot(world, 0, false).timeLeft).toBe(0);
    world.time = 30;
    expect(buildSnapshot(world, 0, false).timeLeft).toBe(RUN_SECONDS - 30);
  });

  it('passes through the kill count and the paused flag', () => {
    const { world } = createSim({ seed: 5 });
    const snapshot = buildSnapshot(world, 12, true);
    expect(snapshot.kills).toBe(12);
    expect(snapshot.paused).toBe(true);
  });

  it('never shows negative HP', () => {
    const { world } = createSim({ seed: 5 });
    const player = world.players[0];
    if (player) player.hp = -4;
    expect(buildSnapshot(world, 0, false).hp).toBe(0);
  });

  it('is a copy: changing the world afterwards does not change it', () => {
    const { world } = createSim({ seed: 5 });
    const snapshot = buildSnapshot(world, 0, false);
    world.level = 9;
    expect(snapshot.level).toBe(1);
  });
});

describe('buildSummary', () => {
  it('reports a won or lost run with the seed', () => {
    const { world } = createSim({ seed: 77 });
    world.outcome = 'won';
    world.time = 180;
    world.level = 4;
    expect(buildSummary(world, 31)).toEqual({
      result: 'won',
      time: 180,
      kills: 31,
      level: 4,
      seed: 77,
    });
    world.outcome = 'lost';
    expect(buildSummary(world, 3).result).toBe('lost');
  });
});
