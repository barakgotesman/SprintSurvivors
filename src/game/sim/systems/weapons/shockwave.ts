import type { WeaponDef } from '@/game/content';
import { at, distSq } from '@/lib';
import type { PlayerState, WeaponSlot, World } from '../../state/world';
import { hurtEnemy, isHurtable, knockEnemy } from './hit';

/**
 * A blast around the player at a steady rhythm: it hurts and shoves every teammate in reach (Force
 * Push). It waits until at least one teammate is in range, so it is never wasted on an empty room.
 *
 * @param world - The world to update.
 * @param player - The weapon's owner.
 * @param slot - The weapon slot (its cooldown is advanced here).
 * @param def - The weapon's definition.
 * @param dt - Seconds per tick.
 */
export function shockwaveBehavior(
  world: World,
  player: PlayerState,
  slot: WeaponSlot,
  def: WeaponDef,
  dt: number,
): void {
  if (def.behavior !== 'shockwave') {
    return;
  }
  slot.cooldown -= dt * player.stats.fireRate;
  const level = def.levels[slot.level - 1];
  if (!level || slot.cooldown > 0) {
    return;
  }
  const { enemies, hash, queryBuffer } = world;
  const found = hash.query(player.x, player.y, level.radius, queryBuffer);
  let hit = 0;
  for (let k = 0; k < found; k++) {
    const e = at(queryBuffer, k);
    if (
      !isHurtable(world, e) ||
      distSq(player.x, player.y, at(enemies.x, e), at(enemies.y, e)) > level.radius * level.radius
    ) {
      continue;
    }
    hurtEnemy(world, e, level.damage * player.stats.damage);
    knockEnemy(world, e, player.x, player.y, level.knockback);
    hit++;
  }
  if (hit === 0) {
    slot.cooldown = 0;
    return;
  }
  world.events.push({ type: 'shockwave', x: player.x, y: player.y, radius: level.radius });
  slot.cooldown += level.cooldown;
}
