import { ENEMIES, ENEMY_IDS, LOOT, SCALING, SPAWN, STAGES, SURGES } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { addEnemy, makeCtx, makeSim } from '../testHelpers';
import { runEndSystem } from './runEnd';
import { pickEnemyKind, spawnEnemy, spawnInterval, spawningSystem } from './spawning';
import { timelineSystem } from './timeline';

describe('spawnInterval', () => {
  it('matches max(0.1, 0.62 - t * 0.0034)', () => {
    expect(spawnInterval(0)).toBeCloseTo(0.62, 6);
    expect(spawnInterval(100)).toBeCloseTo(0.28, 6);
    expect(spawnInterval(180)).toBe(SPAWN.minInterval);
  });
});

describe('pickEnemyKind', () => {
  it('only spawns the first stage teammates in stage one, and never a boss', () => {
    const { world } = makeSim();
    const allowed = new Set(Object.keys(STAGES[0]?.weights ?? {}));
    for (let i = 0; i < 300; i++) {
      expect(allowed.has(ENEMY_IDS[pickEnemyKind(world)] ?? '')).toBe(true);
    }
  });

  it('brings in new teammate types in later stages', () => {
    const { world } = makeSim();
    world.stage = STAGES.length - 1;
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      seen.add(pickEnemyKind(world));
    }
    expect(seen.has(ENEMY_IDS.indexOf('manager'))).toBe(true);
    expect(seen.has(ENEMY_IDS.indexOf('qa'))).toBe(true);
    expect(seen.has(ENEMY_IDS.indexOf('ceo'))).toBe(false);
  });

  it('is repeatable for the same seed', () => {
    const a = makeSim({ seed: 9 });
    const b = makeSim({ seed: 9 });
    a.world.stage = 2;
    b.world.stage = 2;
    for (let i = 0; i < 50; i++) {
      expect(pickEnemyKind(a.world)).toBe(pickEnemyKind(b.world));
    }
  });
});

describe('spawnEnemy', () => {
  it('scales HP with the stage and the time within it', () => {
    const { world } = makeSim();
    const early = spawnEnemy(world, 0, 5, 5);
    world.stage = 1;
    world.stageTime = 90;
    const late = spawnEnemy(world, 0, 5, 5);
    expect(world.enemies.hp[early]).toBeCloseTo(ENEMIES.junior.hp, 4);
    expect(world.enemies.hp[late]).toBeCloseTo(
      ENEMIES.junior.hp * (STAGES[1]?.hpMul ?? 1) * (1 + 90 * SCALING.hpPerSecond),
      3,
    );
  });

  it('returns -1 when the pool is full', () => {
    const { world } = makeSim();
    while (world.enemies.alloc() >= 0) {
      // fill the pool
    }
    expect(spawnEnemy(world, 0, 0, 0)).toBe(-1);
  });
});

describe('spawningSystem', () => {
  it('spawns on a ring around the player at the spawn pace', () => {
    const { world } = makeSim();
    for (let i = 0; i < 10 * 60; i++) {
      spawningSystem(world, makeCtx());
    }
    expect(world.enemies.count).toBeGreaterThan(10);
    for (let i = 0; i < world.enemies.highWater; i++) {
      const d = Math.hypot(world.enemies.x[i] ?? 0, world.enemies.y[i] ?? 0);
      expect(d).toBeCloseTo(SPAWN.ringRadius, 3);
    }
  });
});

describe('timelineSystem', () => {
  it('advances the clock without drifting', () => {
    const { world } = makeSim();
    for (let i = 0; i < 600; i++) {
      timelineSystem(world);
    }
    expect(world.tick).toBe(600);
    expect(world.time).toBeCloseTo(10, 9);
  });

  it('fires each surge once, at its stage time', () => {
    const { world } = makeSim();
    const first = STAGES[0]?.surgeTimes[0] ?? 0;
    world.stageTick = Math.floor((first - 1) * 60);
    world.tick = world.stageTick;
    let fired = 0;
    for (let i = 0; i < 4 * 60; i++) {
      const before = world.surgesFired;
      timelineSystem(world);
      fired += world.surgesFired - before;
    }
    expect(fired).toBe(1);
    expect(world.enemies.count).toBe(SURGES.count);
    expect(world.events.filter((e) => e.type === 'surge')).toHaveLength(1);
  });

  it('sends the boss in when the stage timer runs out, once', () => {
    const { world } = makeSim();
    world.surgesFired = STAGES[0]?.surgeTimes.length ?? 0;
    world.stageTick = Math.floor((STAGES[0]?.seconds ?? 0) * 60) - 1;
    for (let i = 0; i < 10; i++) {
      timelineSystem(world);
    }
    expect(world.bossSpawned).toBe(true);
    expect(world.events.filter((e) => e.type === 'bossSpawned')).toHaveLength(1);
    expect(world.bossSlot).toBeGreaterThanOrEqual(0);
    expect(world.enemies.count).toBe(1 + LOOT.bossEscort);
  });

  it('moves to the next stage when the boss is closed, turning the crowd into loot', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 5, 5);
    world.bossDown = true;
    timelineSystem(world);
    expect(world.stage).toBe(1);
    expect(world.stageTick).toBe(0);
    expect(world.stagesCleared).toBe(1);
    expect(world.enemies.count).toBe(0);
    expect(world.pickups.count).toBe(1);
    expect(world.pickups.magnet[0]).toBe(1);
    expect(world.events.map((e) => e.type)).toEqual(['stageCleared', 'stageStarted']);
  });

  it('does not advance past the last stage', () => {
    const { world } = makeSim();
    world.stage = STAGES.length - 1;
    world.bossDown = true;
    timelineSystem(world);
    expect(world.stage).toBe(STAGES.length - 1);
  });
});

describe('runEndSystem', () => {
  it('keeps running while players live and time remains', () => {
    const { world } = makeSim();
    runEndSystem(world);
    expect(world.outcome).toBe('running');
  });

  it('loses when every player is down', () => {
    const { world } = makeSim({ playerCount: 2 });
    for (const player of world.players) {
      player.alive = false;
    }
    runEndSystem(world);
    expect(world.outcome).toBe('lost');
    expect(world.events).toContainEqual({ type: 'runEnded', result: 'lost', time: 0 });
  });

  it('keeps running while at least one of two players is up', () => {
    const { world } = makeSim({ playerCount: 2 });
    const first = world.players[0];
    if (!first) throw new Error('no player');
    first.alive = false;
    runEndSystem(world);
    expect(world.outcome).toBe('running');
  });

  it('wins when the last stage boss is closed, not before', () => {
    const { world } = makeSim();
    world.stage = STAGES.length - 1;
    runEndSystem(world);
    expect(world.outcome).toBe('running');
    world.bossDown = true;
    runEndSystem(world);
    expect(world.outcome).toBe('won');
  });

  it('does not win when an earlier boss is closed', () => {
    const { world } = makeSim();
    world.bossDown = true;
    runEndSystem(world);
    expect(world.outcome).toBe('running');
  });
});
