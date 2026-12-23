import { COMBAT, ENEMIES, PASSIVE_IDS, PLAYER, TICK_DT, WEAPONS } from '@/game/content';
import { describe, expect, it } from 'vitest';
import type { PlayerState, World } from '../../state/world';
import { addEnemy, makeCtx, makeSim } from '../../testHelpers';
import { recomputeStats } from '../../upgrades';
import { damageSystem } from '../damage';
import { spatialHashSystem } from '../spatialHash';
import { steeringSystem } from '../steering';
import { targetingSystem } from '../targeting';
import { weaponsSystem } from '.';
import { orbitBodyPosition } from './orbit';

/**
 * Gives the first player exactly one weapon.
 *
 * @param world - The world.
 * @param id - Weapon id.
 * @param level - Weapon level.
 * @returns The player.
 */
function armWith(
  world: World,
  id: 'laptop' | 'duck' | 'forcePush' | 'stackOverflow',
  level = 1,
): PlayerState {
  const player = world.players[0];
  if (!player) throw new Error('no player');
  player.weapons = [{ id, level, cooldown: 0, phase: 0 }];
  return player;
}

/**
 * Sets a passive level and recomputes stats.
 *
 * @param player - The player.
 * @param id - Passive id.
 * @param level - Level to set.
 */
function setPassive(player: PlayerState, id: string, level: number): void {
  player.passives[PASSIVE_IDS.indexOf(id as (typeof PASSIVE_IDS)[number])] = level;
  recomputeStats(player);
}

describe('orbit weapon (Rubber Duck)', () => {
  it('spreads its bodies evenly around the player at the orbit radius', () => {
    const level = WEAPONS.duck.levels[1];
    const a = orbitBodyPosition(0, 0, 0, level, 0, { x: 0, y: 0 });
    const b = orbitBodyPosition(0, 0, 0, level, 1, { x: 0, y: 0 });
    expect(Math.hypot(a.x, a.y)).toBeCloseTo(level.radius, 6);
    expect(a.x).toBeCloseTo(-b.x, 6);
    expect(a.y).toBeCloseTo(-b.y, 6);
  });

  it('hurts and shoves a teammate it touches', () => {
    const { world } = makeSim();
    armWith(world, 'duck');
    const enemy = addEnemy(world, 'manager', WEAPONS.duck.levels[0].radius, 0);
    const before = world.enemies.hp[enemy] ?? 0;
    weaponsSystem(world, makeCtx());
    expect(world.enemies.hp[enemy]).toBeLessThan(before);
    expect(world.enemies.knockX[enemy]).toBeGreaterThan(0);
  });

  it('hits the same teammate only once per hit interval', () => {
    const { world } = makeSim();
    armWith(world, 'duck');
    const enemy = addEnemy(world, 'manager', WEAPONS.duck.levels[0].radius, 0);
    weaponsSystem(world, makeCtx());
    const afterFirst = world.enemies.hp[enemy] ?? 0;
    // The body keeps turning but the same teammate is still on cooldown.
    world.enemies.x[enemy] = WEAPONS.duck.levels[0].radius;
    world.enemies.y[enemy] = 0;
    world.hash.rebuild(world.enemies);
    weaponsSystem(world, makeCtx());
    expect(world.enemies.hp[enemy]).toBe(afterFirst);
    expect(world.enemies.hitCooldown[enemy]).toBeGreaterThan(0);
  });

  it('keeps turning', () => {
    const { world } = makeSim();
    const player = armWith(world, 'duck');
    weaponsSystem(world, makeCtx());
    expect(player.weapons[0]?.phase).toBeCloseTo(WEAPONS.duck.levels[0].speed * TICK_DT, 6);
  });
});

describe('shockwave weapon (Force Push)', () => {
  it('hurts and shoves every teammate in reach and announces the blast', () => {
    const { world } = makeSim();
    armWith(world, 'forcePush');
    const near = addEnemy(world, 'manager', 2, 0);
    const far = addEnemy(world, 'manager', 30, 0);
    const hp = world.enemies.hp[near] ?? 0;
    weaponsSystem(world, makeCtx());
    expect(world.enemies.hp[near]).toBe(hp - WEAPONS.forcePush.levels[0].damage);
    expect(world.enemies.knockX[near]).toBeGreaterThan(0);
    expect(world.enemies.knockX[far]).toBe(0);
    expect(world.events).toContainEqual({
      type: 'shockwave',
      x: 0,
      y: 0,
      radius: WEAPONS.forcePush.levels[0].radius,
    });
  });

  it('waits instead of wasting a blast on an empty room', () => {
    const { world } = makeSim();
    const player = armWith(world, 'forcePush');
    weaponsSystem(world, makeCtx());
    expect(world.events).toHaveLength(0);
    expect(player.weapons[0]?.cooldown).toBe(0);
  });

  it('recharges after a blast', () => {
    const { world } = makeSim();
    const player = armWith(world, 'forcePush');
    addEnemy(world, 'manager', 2, 0);
    weaponsSystem(world, makeCtx());
    expect(player.weapons[0]?.cooldown).toBeGreaterThan(0);
    world.events.length = 0;
    weaponsSystem(world, makeCtx());
    expect(world.events).toHaveLength(0);
  });
});

describe('zone weapon (Stack Overflow)', () => {
  it('strikes teammates in range and announces each strike', () => {
    const { world } = makeSim();
    armWith(world, 'stackOverflow');
    const enemies = [addEnemy(world, 'manager', 3, 0), addEnemy(world, 'manager', -3, 1)];
    const before = enemies.map((e) => world.enemies.hp[e] ?? 0);
    weaponsSystem(world, makeCtx());
    const strikes = world.events.filter((e) => e.type === 'zoneStrike');
    expect(strikes.length).toBeGreaterThan(0);
    expect(strikes.length).toBeLessThanOrEqual(WEAPONS.stackOverflow.levels[0].strikes);
    const hurt = enemies.filter((e, i) => (world.enemies.hp[e] ?? 0) < (before[i] ?? 0));
    expect(hurt.length).toBeGreaterThan(0);
  });

  it('does nothing while nobody is in range', () => {
    const { world } = makeSim();
    armWith(world, 'stackOverflow');
    addEnemy(world, 'manager', 80, 0);
    weaponsSystem(world, makeCtx());
    expect(world.events).toHaveLength(0);
  });

  it('is repeatable for the same seed', () => {
    /**
     * Plays one volley and reads every target's HP.
     *
     * @returns The HP of each target afterwards.
     */
    const run = (): number[] => {
      const { world } = makeSim({ seed: 11 });
      armWith(world, 'stackOverflow');
      const ids = [4, 5, 6, 7].map((x, i) => addEnemy(world, 'manager', x, i));
      weaponsSystem(world, makeCtx());
      return ids.map((e) => world.enemies.hp[e] ?? 0);
    };
    expect(run()).toEqual(run());
  });
});

describe('passives that change weapons', () => {
  /**
   * Counts the volleys a laptop fires in five seconds against a distant target.
   *
   * @param passive - Optional passive to set first.
   * @param level - Its level.
   * @returns Projectiles in flight at the end (no collisions are run).
   */
  function volleys(passive?: string, level = 0): number {
    const { world } = makeSim();
    const player = armWith(world, 'laptop');
    if (passive) setPassive(player, passive, level);
    addEnemy(world, 'manager', 12, 0);
    for (let i = 0; i < 5 * 60; i++) {
      weaponsSystem(world, makeCtx());
    }
    return world.projectiles.count;
  }

  it('Mechanical Keyboard fires faster', () => {
    expect(volleys('keyboard', 5)).toBeGreaterThan(volleys());
  });

  it('Second Monitor adds a projectile per volley', () => {
    expect(volleys('monitor', 1)).toBe(volleys() * 2);
  });

  it('Clean Code raises projectile damage', () => {
    const { world } = makeSim();
    const player = armWith(world, 'laptop');
    setPassive(player, 'cleanCode', 2);
    addEnemy(world, 'manager', 8, 0);
    weaponsSystem(world, makeCtx());
    expect(world.projectiles.damage[0]).toBeCloseTo(WEAPONS.laptop.levels[0].damage * 1.3, 4);
  });
});

describe('defence', () => {
  it('Noise-Cancelling Headphones reduce contact damage', () => {
    const { world } = makeSim();
    const player = armWith(world, 'laptop');
    setPassive(player, 'headphones', 5);
    addEnemy(world, 'junior', 0.5, 0);
    damageSystem(world, makeCtx());
    expect(player.hp).toBeCloseTo(PLAYER.maxHp - ENEMIES.junior.contactDamage * 0.6, 4);
  });

  it('the Unit Tests shield soaks one hit, then recharges', () => {
    const { world } = makeSim();
    const player = armWith(world, 'laptop');
    setPassive(player, 'unitTests', 1);
    const junior = addEnemy(world, 'junior', 0.5, 0);
    damageSystem(world, makeCtx());
    expect(player.hp).toBe(PLAYER.maxHp);
    expect(player.shield).toBe(0);
    world.enemies.release(junior);
    const ticks = Math.ceil(COMBAT.shieldRecharge / TICK_DT) + 5;
    for (let i = 0; i < ticks; i++) {
      damageSystem(world, makeCtx());
    }
    expect(player.shield).toBe(1);
  });
});

describe('knockback', () => {
  it('slides a shoved teammate away and then fades out', () => {
    const { world } = makeSim();
    const enemy = addEnemy(world, 'manager', 20, 0);
    world.enemies.knockX[enemy] = 20;
    const start = world.enemies.x[enemy] ?? 0;
    for (let i = 0; i < 120; i++) {
      targetingSystem(world);
      spatialHashSystem(world);
      steeringSystem(world, makeCtx());
    }
    expect(Math.abs(world.enemies.knockX[enemy] ?? 1)).toBeLessThan(0.01);
    // The shove outweighs the slow chase toward the player for a while, so it ends up further out.
    expect(world.enemies.x[enemy]).not.toBe(start);
  });
});
