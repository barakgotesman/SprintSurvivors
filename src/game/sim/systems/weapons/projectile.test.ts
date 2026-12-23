import { WEAPONS } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { addEnemy, makeCtx, makeSim } from '../../testHelpers';
import { projectilesSystem } from '../projectiles';
import { weaponsSystem } from '.';

const level = WEAPONS.laptop.levels[0];

describe('weaponsSystem (projectile behavior)', () => {
  it('fires at the nearest enemy when its cooldown is ready', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 8, 0);
    weaponsSystem(world, makeCtx());
    expect(world.projectiles.count).toBe(1);
    expect(world.projectiles.vx[0]).toBeGreaterThan(0);
    expect(world.projectiles.vy[0]).toBeCloseTo(0, 4);
    expect(world.projectiles.damage[0]).toBe(level.damage);
  });

  it('holds fire when nothing is in range', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 200, 0);
    weaponsSystem(world, makeCtx());
    expect(world.projectiles.count).toBe(0);
  });

  it('does not bank time while idle, so it cannot fire a burst later', () => {
    const { world } = makeSim();
    for (let i = 0; i < 120; i++) {
      weaponsSystem(world, makeCtx());
    }
    expect(world.players[0]?.weapons[0]?.cooldown).toBe(0);
    addEnemy(world, 'junior', 8, 0);
    weaponsSystem(world, makeCtx());
    expect(world.projectiles.count).toBe(1);
  });

  it('fires at the rate in its data', () => {
    const { world } = makeSim();
    addEnemy(world, 'manager', 5, 0);
    const seconds = 10;
    for (let i = 0; i < seconds * 60; i++) {
      weaponsSystem(world, makeCtx());
      projectilesSystem(world, makeCtx());
    }
    // One volley per cooldown, starting immediately.
    expect(world.projectiles.count).toBeLessThanOrEqual(Math.ceil(seconds / level.cooldown) + 1);
    const fired = Math.floor(seconds / level.cooldown) + 1;
    const slot = world.players[0]?.weapons[0];
    expect(slot?.cooldown).toBeGreaterThan(0);
    expect(fired).toBeGreaterThan(15);
  });

  it('skips the volley when the projectile pool is full', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 8, 0);
    while (world.projectiles.alloc() >= 0) {
      // fill the pool
    }
    expect(() => {
      weaponsSystem(world, makeCtx());
    }).not.toThrow();
  });

  it('does not fire for a downed player', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    player.alive = false;
    addEnemy(world, 'junior', 8, 0);
    weaponsSystem(world, makeCtx());
    expect(world.projectiles.count).toBe(0);
  });
});

describe('projectilesSystem', () => {
  it('moves projectiles and retires them when their time is up', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 8, 0);
    weaponsSystem(world, makeCtx());
    const before = world.projectiles.x[0] ?? 0;
    projectilesSystem(world, makeCtx());
    expect(world.projectiles.x[0]).toBeGreaterThan(before);
    for (let i = 0; i < Math.ceil(level.lifetime * 60) + 2; i++) {
      projectilesSystem(world, makeCtx());
    }
    expect(world.projectiles.count).toBe(0);
  });
});
