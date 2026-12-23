import { at } from '@/lib';
import type { WeaponDef } from '@/game/content';
import type { PlayerState, WeaponSlot, World } from '../../state/world';
import { nearestEnemy } from '../targeting';

/**
 * Fires volleys of code at the nearest teammate. Used by the Laptop and any other weapon whose
 * behavior is `projectile`; the numbers come from the weapon's data.
 *
 * @param world - The world to update.
 * @param player - The weapon's owner.
 * @param slot - The weapon slot (its cooldown is advanced here).
 * @param def - The weapon's definition.
 * @param dt - Seconds per tick.
 */
export function projectileBehavior(
  world: World,
  player: PlayerState,
  slot: WeaponSlot,
  def: WeaponDef,
  dt: number,
): void {
  slot.cooldown -= dt;
  const level = def.levels[slot.level - 1];
  if (!level || slot.cooldown > 0) {
    return;
  }
  const range = level.speed * level.lifetime;
  const target = nearestEnemy(world, player.x, player.y, range);
  if (target < 0) {
    // Nothing to shoot: stay ready instead of banking time for a burst later.
    slot.cooldown = 0;
    return;
  }
  const angle = Math.atan2(
    at(world.enemies.y, target) - player.y,
    at(world.enemies.x, target) - player.x,
  );
  const { projectiles } = world;
  for (let n = 0; n < level.count; n++) {
    const slotIndex = projectiles.alloc();
    if (slotIndex < 0) {
      break;
    }
    const a = angle + (n - (level.count - 1) / 2) * level.spread;
    projectiles.x[slotIndex] = player.x;
    projectiles.y[slotIndex] = player.y;
    projectiles.prevX[slotIndex] = player.x;
    projectiles.prevY[slotIndex] = player.y;
    projectiles.vx[slotIndex] = Math.cos(a) * level.speed;
    projectiles.vy[slotIndex] = Math.sin(a) * level.speed;
    projectiles.life[slotIndex] = level.lifetime;
    projectiles.damage[slotIndex] = level.damage;
    projectiles.radius[slotIndex] = level.radius;
    projectiles.pierceLeft[slotIndex] = level.pierce;
    projectiles.lastHit[slotIndex] = -1;
    projectiles.owner[slotIndex] = player.index;
  }
  // Keep the leftover fraction so the average fire rate matches the data exactly.
  slot.cooldown += level.cooldown;
}
