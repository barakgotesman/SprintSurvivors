import { ENEMIES, ENEMY_IDS, SCALING, SPAWN, SURGES } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { makeCtx, makeSim } from '../testHelpers';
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
  it('only spawns juniors at the start', () => {
    const { world } = makeSim();
    for (let i = 0; i < 200; i++) {
      expect(pickEnemyKind(world)).toBe(ENEMY_IDS.indexOf('junior'));
    }
  });

  it('brings in every type by the end of the sprint', () => {
    const { world } = makeSim();
    world.time = 150;
    const seen = new Set<number>();
    for (let i = 0; i < 2000; i++) {
      seen.add(pickEnemyKind(world));
    }
    expect(seen.size).toBe(ENEMY_IDS.length);
  });

  it('is repeatable for the same seed', () => {
    const a = makeSim({ seed: 9 });
    const b = makeSim({ seed: 9 });
    a.world.time = 100;
    b.world.time = 100;
    for (let i = 0; i < 50; i++) {
      expect(pickEnemyKind(a.world)).toBe(pickEnemyKind(b.world));
    }
  });
});

describe('spawnEnemy', () => {
  it('scales HP with elapsed time', () => {
    const { world } = makeSim();
    const early = spawnEnemy(world, 0, 5, 5);
    world.time = 90;
    const late = spawnEnemy(world, 0, 5, 5);
    expect(world.enemies.hp[early]).toBeCloseTo(ENEMIES.junior.hp, 4);
    expect(world.enemies.hp[late]).toBeCloseTo(
      ENEMIES.junior.hp * (1 + 90 * SCALING.hpPerSecond),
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

  it('fires each surge once, at its time', () => {
    const { world } = makeSim();
    world.tick = 34 * 60;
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

  it('wins when the sprint timer runs out', () => {
    const { world } = makeSim();
    world.time = 180;
    runEndSystem(world);
    expect(world.outcome).toBe('won');
  });
});
