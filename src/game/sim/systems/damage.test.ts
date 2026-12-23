import { ENEMIES, PLAYER, TICK_DT } from '@/game/content';
import { describe, expect, it } from 'vitest';
import { addEnemy, addProjectile, makeCtx, makeSim } from '../testHelpers';
import { damageSystem } from './damage';

describe('damageSystem: projectiles', () => {
  it('damages an enemy it touches and is used up', () => {
    const { world } = makeSim();
    const enemy = addEnemy(world, 'junior', 10, 0);
    const before = world.enemies.hp[enemy] ?? 0;
    addProjectile(world, 10, 0, 15);
    damageSystem(world, makeCtx());
    expect(world.enemies.hp[enemy]).toBe(before - 15);
    expect(world.projectiles.count).toBe(0);
  });

  it('misses an enemy that is too far away', () => {
    const { world } = makeSim();
    const enemy = addEnemy(world, 'junior', 10, 0);
    const before = world.enemies.hp[enemy] ?? 0;
    addProjectile(world, 13, 0, 15);
    damageSystem(world, makeCtx());
    expect(world.enemies.hp[enemy]).toBe(before);
    expect(world.projectiles.count).toBe(1);
  });

  it('passes through as many enemies as its pierce allows, hitting each once', () => {
    const { world } = makeSim();
    const first = addEnemy(world, 'junior', 10, 0);
    const second = addEnemy(world, 'junior', 10.1, 0);
    addProjectile(world, 10.05, 0, 10, 1);
    damageSystem(world, makeCtx());
    damageSystem(world, makeCtx());
    expect(world.enemies.hp[first]).toBeCloseTo(ENEMIES.junior.hp - 10, 4);
    expect(world.enemies.hp[second]).toBeCloseTo(ENEMIES.junior.hp - 10, 4);
    expect(world.projectiles.count).toBe(0);
  });

  it('ignores enemies already at zero HP', () => {
    const { world } = makeSim();
    const enemy = addEnemy(world, 'junior', 10, 0);
    world.enemies.hp[enemy] = 0;
    addProjectile(world, 10, 0, 15);
    damageSystem(world, makeCtx());
    expect(world.projectiles.count).toBe(1);
  });
});

describe('damageSystem: contact', () => {
  it('hurts a player touched by a teammate and starts the immunity window', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 0.5, 0);
    damageSystem(world, makeCtx());
    const player = world.players[0];
    expect(player?.hp).toBe(PLAYER.maxHp - ENEMIES.junior.contactDamage);
    expect(player?.invuln).toBeCloseTo(PLAYER.invulnSeconds, 6);
    expect(world.events).toContainEqual({
      type: 'playerHit',
      player: 0,
      damage: ENEMIES.junior.contactDamage,
    });
  });

  it('takes only the strongest touching teammate, once per window', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 0.5, 0);
    addEnemy(world, 'manager', -0.8, 0);
    damageSystem(world, makeCtx());
    expect(world.players[0]?.hp).toBe(PLAYER.maxHp - ENEMIES.manager.contactDamage);
    damageSystem(world, makeCtx());
    expect(world.players[0]?.hp).toBe(PLAYER.maxHp - ENEMIES.manager.contactDamage);
  });

  it('hurts again after the immunity window ends', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 0.5, 0);
    damageSystem(world, makeCtx());
    const ticks = Math.ceil(PLAYER.invulnSeconds / TICK_DT) + 1;
    for (let i = 0; i < ticks; i++) {
      damageSystem(world, makeCtx());
    }
    expect(world.players[0]?.hp).toBe(PLAYER.maxHp - 2 * ENEMIES.junior.contactDamage);
  });

  it('downs a player at zero HP', () => {
    const { world } = makeSim();
    const player = world.players[0];
    if (!player) throw new Error('no player');
    player.hp = 3;
    addEnemy(world, 'junior', 0.5, 0);
    damageSystem(world, makeCtx());
    expect(player.hp).toBe(0);
    expect(player.alive).toBe(false);
    expect(world.events).toContainEqual({ type: 'playerDown', player: 0 });
  });

  it('does not hurt a player that is out of reach', () => {
    const { world } = makeSim();
    addEnemy(world, 'junior', 5, 0);
    damageSystem(world, makeCtx());
    expect(world.players[0]?.hp).toBe(PLAYER.maxHp);
  });
});
