import { ENEMIES, PICKUP, PLAYER, TICK_DT, XP } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { addEnemy, addPickup, makeCtx, makeSim } from '../testHelpers';
import { deathsSystem } from './deaths';
import { levelingSystem, xpToNext } from './leveling';
import { pickupsSystem } from './pickups';

describe('deathsSystem', () => {
  it('removes a teammate at zero HP, announces it and drops story points', () => {
    const { world } = makeSim();
    const slot = addEnemy(world, 'manager', 4, 2);
    world.enemies.hp[slot] = 0;
    deathsSystem(world);
    expect(world.enemies.count).toBe(0);
    expect(world.events).toContainEqual({ type: 'enemyKilled', enemy: 'manager', x: 4, y: 2 });
    // A tough teammate drops several gems that add up to its points, scattered near where it fell.
    expect(world.pickups.count).toBeGreaterThanOrEqual(3);
    let total = 0;
    for (let i = 0; i < world.pickups.highWater; i++) {
      if (world.pickups.kind[i] === 0) total += world.pickups.value[i] ?? 0;
    }
    expect(total).toBe(ENEMIES.manager.points);
    expect(Math.abs((world.pickups.x[0] ?? 0) - 4)).toBeLessThan(2);
  });

  it('leaves healthy teammates alone', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 4, 2);
    deathsSystem(world);
    expect(world.enemies.count).toBe(1);
    expect(world.events).toHaveLength(0);
  });

  it('still removes the teammate when the pickup pool is full', () => {
    const { world } = makeSim();
    while (world.pickups.alloc() >= 0) {
      // fill the pool
    }
    const slot = addEnemy(world, 'junior', 1, 1);
    world.enemies.hp[slot] = -5;
    expect(() => {
      deathsSystem(world);
    }).not.toThrow();
    expect(world.enemies.count).toBe(0);
  });
});

describe('pickupsSystem', () => {
  it('collects story points that touch the player', () => {
    const { world } = makeSim();
    addPickup(world, 0.3, 0, 2);
    pickupsSystem(world, makeCtx());
    expect(world.pickups.count).toBe(0);
    expect(world.xp).toBe(2);
    expect(world.events).toContainEqual({
      type: 'pickupCollected',
      player: 0,
      kind: 'gem',
      value: 2,
    });
  });

  it('pulls points inside the pickup radius toward the player', () => {
    const { world } = makeSim();
    addPickup(world, 2, 0, 1);
    pickupsSystem(world, makeCtx());
    expect(world.pickups.x[0]).toBeCloseTo(2 - PICKUP.magnetSpeed * TICK_DT, 5);
    expect(world.pickups.magnet[0]).toBe(1);
  });

  it('keeps pulling a magnetized point even if the player moves away', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    addPickup(world, 2, 0, 1);
    pickupsSystem(world, makeCtx());
    player.x = -(PLAYER.pickupRadius + 5);
    const before = world.pickups.x[0] ?? 0;
    pickupsSystem(world, makeCtx());
    expect(world.pickups.x[0]).toBeLessThan(before);
  });

  it('leaves faraway points alone', () => {
    const { world } = makeSim();
    addPickup(world, 30, 0, 1);
    pickupsSystem(world, makeCtx());
    expect(world.pickups.x[0]).toBe(30);
    expect(world.pickups.magnet[0]).toBe(0);
  });

  it('does nothing when every player is down', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    player.alive = false;
    addPickup(world, 0.2, 0, 1);
    pickupsSystem(world, makeCtx());
    expect(world.pickups.count).toBe(1);
  });
});

describe('levelingSystem', () => {
  it('follows the XP formula from the design', () => {
    expect(xpToNext(1)).toBeCloseTo(XP.base + 1 * XP.perLevel, 6);
    expect(xpToNext(10)).toBeCloseTo(25, 6);
  });

  it('levels up when enough story points are collected and keeps the remainder', () => {
    const { world } = makeSim();
    world.xp = xpToNext(1) + 1;
    levelingSystem(world);
    expect(world.level).toBe(2);
    expect(world.xp).toBeCloseTo(1, 6);
    expect(world.events).toContainEqual({ type: 'levelUp', level: 2 });
  });

  it('can climb several levels at once', () => {
    const { world } = makeSim();
    world.xp = 100;
    levelingSystem(world);
    expect(world.level).toBeGreaterThan(3);
    expect(world.xp).toBeLessThan(xpToNext(world.level));
  });

  it('does nothing below the threshold', () => {
    const { world } = makeSim();
    world.xp = 1;
    levelingSystem(world);
    expect(world.level).toBe(1);
    expect(world.events).toHaveLength(0);
  });
});
