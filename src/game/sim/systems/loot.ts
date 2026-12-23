import { ENEMY_DEFS, LOOT, PICKUP_KIND, stageDef } from '@/game/content';
import type { World } from '../state/world';

/**
 * Puts one pickup on the floor.
 *
 * @param world - The world to update.
 * @param kind - Index into `PICKUP_KIND_IDS`.
 * @param x - Position x.
 * @param y - Position y.
 * @param value - Story points (gems only).
 * @param magnet - 1 to have it fly to the player right away.
 * @returns The slot, or -1 when the pool is full (the drop is skipped, never reallocated).
 */
export function dropPickup(
  world: World,
  kind: number,
  x: number,
  y: number,
  value: number,
  magnet = 0,
): number {
  const { pickups } = world;
  const slot = pickups.alloc();
  if (slot < 0) {
    return -1;
  }
  pickups.kind[slot] = kind;
  pickups.x[slot] = x;
  pickups.y[slot] = y;
  pickups.prevX[slot] = x;
  pickups.prevY[slot] = y;
  pickups.value[slot] = value;
  pickups.magnet[slot] = magnet;
  return slot;
}

/**
 * Drops one pickup a random short distance from a point, so a pile of drops fans out instead of
 * stacking on one pixel.
 *
 * @param world - The world to update.
 * @param kind - Index into `PICKUP_KIND_IDS`.
 * @param x - Centre x.
 * @param y - Centre y.
 * @param value - Story points (gems only).
 * @param scatter - Largest distance from the centre.
 */
function dropScattered(
  world: World,
  kind: number,
  x: number,
  y: number,
  value: number,
  scatter: number,
): void {
  const angle = world.rng.next() * Math.PI * 2;
  // The square root spreads drops evenly over the disc instead of bunching them at the centre.
  const distance = Math.sqrt(world.rng.next()) * scatter;
  dropPickup(world, kind, x + Math.cos(angle) * distance, y + Math.sin(angle) * distance, value);
}

/**
 * Everything a closed task leaves behind. Story points scale with the stage; tough teammates drop
 * a handful of gems, regular ones sometimes drop a coffee or a magnet, and a boss drops a gem
 * shower, a coffee and a chest with a free upgrade.
 *
 * @param world - The world to update.
 * @param enemyKind - Index into `ENEMY_IDS` of the teammate that fell.
 * @param x - Where it fell, x.
 * @param y - Where it fell, y.
 */
export function dropLoot(world: World, enemyKind: number, x: number, y: number): void {
  const def = ENEMY_DEFS[enemyKind];
  if (!def) {
    return;
  }
  const total = Math.max(1, Math.round(def.points * stageDef(world.stage).lootMul));
  if (def.boss) {
    const each = Math.max(1, Math.round(total / LOOT.bossGemCount));
    for (let n = 0; n < LOOT.bossGemCount; n++) {
      dropScattered(world, PICKUP_KIND.gem, x, y, each, LOOT.bossScatter);
    }
    dropScattered(world, PICKUP_KIND.coffee, x, y, 0, LOOT.bossCoffeeScatter);
    dropPickup(world, PICKUP_KIND.chest, x, y, 0);
    return;
  }
  const count = def.points >= LOOT.toughPoints ? LOOT.toughGemCount : 1;
  const each = Math.max(1, Math.round(total / count));
  for (let n = 0; n < count; n++) {
    dropScattered(world, PICKUP_KIND.gem, x, y, each, count > 1 ? LOOT.scatter : 0);
  }
  if (world.rng.next() < LOOT.coffeeChance) {
    dropScattered(world, PICKUP_KIND.coffee, x, y, 0, LOOT.scatter);
  } else if (world.rng.next() < LOOT.magnetChance) {
    dropScattered(world, PICKUP_KIND.magnet, x, y, 0, LOOT.scatter);
  }
}
