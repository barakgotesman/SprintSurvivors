import type { WeaponDef, ZoneLevel } from '@/game/content';
import { at, distSq } from '@/lib';
import type { PlayerState, WeaponSlot, World } from '../../state/world';
import { hurtEnemy, isHurtable } from './hit';

/**
 * Hurts every teammate inside one strike. Uses the scratch buffer because the caller is still
 * reading the main query buffer.
 *
 * @param world - The world to update.
 * @param player - The weapon's owner.
 * @param level - The weapon level's numbers.
 * @param x - Strike centre x.
 * @param y - Strike centre y.
 */
function strike(world: World, player: PlayerState, level: ZoneLevel, x: number, y: number): void {
  const { enemies, hash, scratchBuffer } = world;
  const found = hash.query(x, y, level.strikeRadius, scratchBuffer);
  for (let k = 0; k < found; k++) {
    const e = at(scratchBuffer, k);
    if (
      isHurtable(world, e) &&
      distSq(x, y, at(enemies.x, e), at(enemies.y, e)) <= level.strikeRadius * level.strikeRadius
    ) {
      hurtEnemy(world, e, level.damage * player.stats.damage);
    }
  }
  world.events.push({ type: 'zoneStrike', x, y, radius: level.strikeRadius });
}

/**
 * Keeps only the teammates within `range` of the player at the front of the query buffer.
 *
 * @param world - The world (its query buffer holds the candidates).
 * @param player - The weapon's owner.
 * @param found - How many candidates the buffer holds.
 * @param range - The weapon's range.
 * @returns How many candidates are in range.
 */
function keepInRange(world: World, player: PlayerState, found: number, range: number): number {
  const { enemies, queryBuffer } = world;
  let kept = 0;
  for (let k = 0; k < found; k++) {
    const e = at(queryBuffer, k);
    if (
      isHurtable(world, e) &&
      distSq(player.x, player.y, at(enemies.x, e), at(enemies.y, e)) <= range * range
    ) {
      queryBuffer[kept] = e;
      kept++;
    }
  }
  return kept;
}

/**
 * Rains strikes on random teammates around the player (Stack Overflow). Targets are drawn with
 * the run's seeded RNG, each teammate is targeted at most once per volley, and nothing happens
 * while no teammate is in range.
 *
 * @param world - The world to update.
 * @param player - The weapon's owner.
 * @param slot - The weapon slot (its cooldown is advanced here).
 * @param def - The weapon's definition.
 * @param dt - Seconds per tick.
 */
export function zoneBehavior(
  world: World,
  player: PlayerState,
  slot: WeaponSlot,
  def: WeaponDef,
  dt: number,
): void {
  if (def.behavior !== 'zone') {
    return;
  }
  slot.cooldown -= dt * player.stats.fireRate;
  const level = def.levels[slot.level - 1];
  if (!level || slot.cooldown > 0) {
    return;
  }
  const { enemies, hash, queryBuffer } = world;
  let candidates = keepInRange(
    world,
    player,
    hash.query(player.x, player.y, level.range, queryBuffer),
    level.range,
  );
  if (candidates === 0) {
    slot.cooldown = 0;
    return;
  }
  for (let n = 0; n < level.strikes && candidates > 0; n++) {
    const pick = world.rng.int(candidates);
    const target = at(queryBuffer, pick);
    // Swap the used target out of the pool so it is not struck twice in one volley.
    candidates--;
    queryBuffer[pick] = at(queryBuffer, candidates);
    strike(world, player, level, at(enemies.x, target), at(enemies.y, target));
  }
  slot.cooldown += level.cooldown;
}
