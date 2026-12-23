import { COMBAT, ENEMY_DEFS, MAX_ENEMY_RADIUS } from '@/game/content';
import type { OrbitLevel, WeaponDef } from '@/game/content';
import { at, distSq } from '@/lib';
import type { PlayerState, WeaponSlot, World } from '../../state/world';
import { hurtEnemy, isHurtable, knockEnemy } from './hit';

/** A point in the world. */
export interface Point {
  x: number;
  y: number;
}

/**
 * Where one orbiting body is. Bodies are spread evenly around the circle and the whole ring turns
 * with the weapon's phase. The renderer calls this too, so what you see is what hits.
 *
 * @param centreX - Orbit centre x (the player).
 * @param centreY - Orbit centre y.
 * @param phase - Angle of the first body in radians.
 * @param level - The weapon level's numbers.
 * @param index - Which body, from 0 to `level.count - 1`.
 * @param out - Receives the position; reused to avoid allocating.
 * @returns `out`.
 */
export function orbitBodyPosition(
  centreX: number,
  centreY: number,
  phase: number,
  level: OrbitLevel,
  index: number,
  out: Point,
): Point {
  const angle = phase + (index / level.count) * Math.PI * 2;
  out.x = centreX + Math.cos(angle) * level.radius;
  out.y = centreY + Math.sin(angle) * level.radius;
  return out;
}

/** Reusable position for the body being checked. */
const body = { x: 0, y: 0 };

/**
 * Hurts every teammate touching one orbiting body, at most once per `orbitHitInterval` each.
 *
 * @param world - The world to update.
 * @param player - The weapon's owner (the knockback pushes away from them).
 * @param level - The weapon level's numbers.
 */
function hitAroundBody(world: World, player: PlayerState, level: OrbitLevel): void {
  const { enemies, hash, queryBuffer } = world;
  const found = hash.query(body.x, body.y, level.bodyRadius + MAX_ENEMY_RADIUS, queryBuffer);
  for (let k = 0; k < found; k++) {
    const e = at(queryBuffer, k);
    if (!isHurtable(world, e) || at(enemies.hitCooldown, e) > 0) {
      continue;
    }
    const reach = level.bodyRadius + (ENEMY_DEFS[at(enemies.kind, e)]?.radius ?? 0);
    if (distSq(body.x, body.y, at(enemies.x, e), at(enemies.y, e)) > reach * reach) {
      continue;
    }
    hurtEnemy(world, e, level.damage * player.stats.damage);
    enemies.hitCooldown[e] = COMBAT.orbitHitInterval;
    knockEnemy(world, e, player.x, player.y, level.knockback);
  }
}

/**
 * Keeps bodies circling the player and hurting what they touch (the Rubber Duck).
 *
 * @param world - The world to update.
 * @param player - The weapon's owner.
 * @param slot - The weapon slot (its phase is advanced here).
 * @param def - The weapon's definition.
 * @param dt - Seconds per tick.
 */
export function orbitBehavior(
  world: World,
  player: PlayerState,
  slot: WeaponSlot,
  def: WeaponDef,
  dt: number,
): void {
  if (def.behavior !== 'orbit') {
    return;
  }
  const level = def.levels[slot.level - 1];
  if (!level) {
    return;
  }
  slot.phase += level.speed * dt;
  for (let i = 0; i < level.count; i++) {
    orbitBodyPosition(player.x, player.y, slot.phase, level, i, body);
    hitAroundBody(world, player, level);
  }
}
