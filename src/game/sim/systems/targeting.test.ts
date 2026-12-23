import { describe, expect, it } from 'vitest';
import { NO_TARGET } from '../state/pools';
import { addEnemy, makeSim } from '../testHelpers';
import { nearestEnemy, targetingSystem } from './targeting';

describe('targetingSystem', () => {
  it('points an enemy at the nearest living player', () => {
    const { world } = makeSim({ playerCount: 2 });
    const [a, b] = world.players;
    if (!a || !b) throw new Error('need two players');
    a.x = -10;
    b.x = 10;
    const left = addEnemy(world, 'junior', -8, 0);
    const right = addEnemy(world, 'junior', 7, 0);
    targetingSystem(world);
    expect(world.enemies.target[left]).toBe(0);
    expect(world.enemies.target[right]).toBe(1);
  });

  it('skips downed players', () => {
    const { world } = makeSim({ playerCount: 2 });
    const [a, b] = world.players;
    if (!a || !b) throw new Error('need two players');
    a.x = -10;
    b.x = 10;
    a.alive = false;
    const slot = addEnemy(world, 'junior', -9, 0);
    targetingSystem(world);
    expect(world.enemies.target[slot]).toBe(1);
  });

  it('gives no target when everyone is down', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    player.alive = false;
    const slot = addEnemy(world, 'junior', 3, 0);
    targetingSystem(world);
    expect(world.enemies.target[slot]).toBe(NO_TARGET);
  });

  it('breaks distance ties toward the lower player index', () => {
    const { world } = makeSim({ playerCount: 2 });
    const [a, b] = world.players;
    if (!a || !b) throw new Error('need two players');
    a.x = -5;
    b.x = 5;
    const slot = addEnemy(world, 'junior', 0, 0);
    targetingSystem(world);
    expect(world.enemies.target[slot]).toBe(0);
  });
});

describe('nearestEnemy', () => {
  it('finds the closest enemy in range', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 8, 0);
    const close = addEnemy(world, 'junior', 3, 0);
    addEnemy(world, 'junior', 5, 5);
    expect(nearestEnemy(world, 0, 0, 20)).toBe(close);
  });

  it('returns -1 when nothing is in range', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 30, 0);
    expect(nearestEnemy(world, 0, 0, 10)).toBe(-1);
  });

  it('breaks ties toward the lower slot', () => {
    const { world } = makeSim();
    const first = addEnemy(world, 'junior', 4, 0);
    addEnemy(world, 'junior', -4, 0);
    expect(nearestEnemy(world, 0, 0, 10)).toBe(first);
  });
});
