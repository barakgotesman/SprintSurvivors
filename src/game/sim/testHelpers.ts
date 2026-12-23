import { ENEMY_IDS, TICK_DT } from '@/game/content';
import type { EnemyId } from '@/game/content';
import type { SimCommand } from './commands';
import { nullPhysics } from './nullPhysics';
import { createSim } from './sim';
import type { CreateSimOptions, Sim } from './sim';
import type { World } from './state/world';
import type { StepContext } from './systems/context';
import { spawnEnemy } from './systems/spawning';

/**
 * Creates a small simulation for a test.
 *
 * @param options - Overrides for the default seed and player count.
 * @returns A fresh simulation at tick 0.
 */
export function makeSim(options: Partial<CreateSimOptions> = {}): Sim {
  return createSim({ seed: 1, ...options });
}

/**
 * Builds the context a system receives, with the fixed tick length and no physics.
 *
 * @param commands - Commands to apply this tick.
 * @returns A step context.
 */
export function makeCtx(commands: readonly SimCommand[] = []): StepContext {
  return { dt: TICK_DT, commands, physics: nullPhysics };
}

/**
 * Puts a teammate of a given type into a world and refreshes the spatial hash so queries see it.
 *
 * @param world - The world to change.
 * @param id - Which teammate to add.
 * @param x - Position x.
 * @param y - Position y.
 * @returns The enemy's slot.
 */
export function addEnemy(world: World, id: EnemyId, x: number, y: number): number {
  const slot = spawnEnemy(world, ENEMY_IDS.indexOf(id), x, y);
  world.hash.rebuild(world.enemies);
  return slot;
}

/**
 * Puts a projectile into a world.
 *
 * @param world - The world to change.
 * @param x - Position x.
 * @param y - Position y.
 * @param damage - Damage on hit.
 * @param pierce - How many enemies it passes through.
 * @returns The projectile's slot.
 */
export function addProjectile(
  world: World,
  x: number,
  y: number,
  damage: number,
  pierce = 0,
): number {
  const { projectiles } = world;
  const slot = projectiles.alloc();
  projectiles.x[slot] = x;
  projectiles.y[slot] = y;
  projectiles.vx[slot] = 0;
  projectiles.vy[slot] = 0;
  projectiles.life[slot] = 1;
  projectiles.damage[slot] = damage;
  projectiles.radius[slot] = 0.25;
  projectiles.pierceLeft[slot] = pierce;
  projectiles.lastHit[slot] = -1;
  return slot;
}

/**
 * Puts a story point into a world.
 *
 * @param world - The world to change.
 * @param x - Position x.
 * @param y - Position y.
 * @param value - Story points it is worth.
 * @returns The pickup's slot.
 */
export function addPickup(world: World, x: number, y: number, value: number): number {
  const slot = world.pickups.alloc();
  world.pickups.x[slot] = x;
  world.pickups.y[slot] = y;
  world.pickups.kind[slot] = 0;
  world.pickups.value[slot] = value;
  world.pickups.magnet[slot] = 0;
  return slot;
}
