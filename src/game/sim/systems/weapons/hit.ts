import { COMBAT } from '@/game/content';
import { at } from '@/lib';
import type { World } from '../../state/world';

/** Below this distance a direction cannot be worked out and a default is used. */
const EPSILON = 1e-6;

/**
 * Damages a teammate. The deaths system removes it once its HP reaches zero.
 *
 * @param world - The world to update.
 * @param slot - The enemy slot.
 * @param amount - Damage to deal.
 */
export function hurtEnemy(world: World, slot: number, amount: number): void {
  world.enemies.hp[slot] = at(world.enemies.hp, slot) - amount;
}

/**
 * Shoves a teammate away from a point. The push is a velocity that decays on its own, so the total
 * distance moved is about `distance`.
 *
 * @param world - The world to update.
 * @param slot - The enemy slot.
 * @param fromX - Where the push comes from, x.
 * @param fromY - Where the push comes from, y.
 * @param distance - Roughly how far to shove the teammate, in world units.
 */
export function knockEnemy(
  world: World,
  slot: number,
  fromX: number,
  fromY: number,
  distance: number,
): void {
  const { enemies } = world;
  const dx = at(enemies.x, slot) - fromX;
  const dy = at(enemies.y, slot) - fromY;
  const length = Math.sqrt(dx * dx + dy * dy);
  // Exactly on top of the source: push along +x so the result is still deterministic.
  const nx = length < EPSILON ? 1 : dx / length;
  const ny = length < EPSILON ? 0 : dy / length;
  const speed = distance * COMBAT.knockbackDecay;
  enemies.knockX[slot] = at(enemies.knockX, slot) + nx * speed;
  enemies.knockY[slot] = at(enemies.knockY, slot) + ny * speed;
}

/**
 * Whether an enemy slot is a living teammate that can still be hurt.
 *
 * @param world - The world to read.
 * @param slot - The enemy slot.
 * @returns True if it is alive and above zero HP.
 */
export function isHurtable(world: World, slot: number): boolean {
  return world.enemies.alive[slot] === 1 && at(world.enemies.hp, slot) > 0;
}
