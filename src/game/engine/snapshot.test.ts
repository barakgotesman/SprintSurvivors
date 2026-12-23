import { STAGES } from '@/game/content';
import { createSim } from '@/game/sim';
import { describe, expect, it } from 'vitest';
import { buildSnapshot, buildSummary } from './snapshot';

describe('buildSnapshot', () => {
  it('copies what the HUD needs from a fresh run', () => {
    const { world } = createSim({ seed: 5 });
    const snapshot = buildSnapshot(world, 0, false);
    expect(snapshot.stage).toBe(1);
    expect(snapshot.stageCount).toBe(STAGES.length);
    expect(snapshot.boss).toBeUndefined();
    expect(snapshot.hp).toBe(snapshot.maxHp);
    expect(snapshot.level).toBe(1);
    expect(snapshot.xp).toBe(0);
    expect(snapshot.xpToNext).toBeGreaterThan(0);
    expect(snapshot.outcome).toBe('running');
    expect(snapshot.weapons).toEqual([{ id: 'laptop', level: 1 }]);
    expect(snapshot.paused).toBe(false);
  });

  it('reports the time until the boss, never below zero, and zero once it is in', () => {
    const { world } = createSim({ seed: 5 });
    const seconds = STAGES[0]?.seconds ?? 0;
    world.stageTime = seconds + 5;
    expect(buildSnapshot(world, 0, false).stageTimeLeft).toBe(0);
    world.stageTime = 30;
    expect(buildSnapshot(world, 0, false).stageTimeLeft).toBe(seconds - 30);
    world.stageTime = 1;
    world.bossSpawned = true;
    expect(buildSnapshot(world, 0, false).stageTimeLeft).toBe(0);
  });

  it('shows the boss health while the boss lives', () => {
    const { world } = createSim({ seed: 5 });
    const slot = world.enemies.alloc();
    world.enemies.hp[slot] = 300;
    world.bossSlot = slot;
    world.bossMaxHp = 650;
    expect(buildSnapshot(world, 0, false).boss).toEqual({ id: 'teamLead', hp: 300, maxHp: 650 });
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
    world.stage = 2;
    world.stagesCleared = 2;
    expect(buildSummary(world, 31)).toEqual({
      result: 'won',
      time: 180,
      stagesCleared: 2,
      stageReached: 3,
      stageCount: STAGES.length,
      kills: 31,
      level: 4,
      seed: 77,
    });
    world.outcome = 'lost';
    expect(buildSummary(world, 3).result).toBe('lost');
  });
});
