import { at, distSq } from '@/lib';
import { NO_TARGET } from '../state/pools';
import type { World } from '../state/world';

/**
 * Points every enemy at the nearest living player. Ties go to the lower player index so the choice
 * never depends on iteration luck.
 *
 * @param world - The world to update.
 */
export function targetingSystem(world: World): void {
  const { enemies, players } = world;
  for (let i = 0; i < enemies.highWater; i++) {
    if (enemies.alive[i] === 0) {
      continue;
    }
    const ex = at(enemies.x, i);
    const ey = at(enemies.y, i);
    let best = NO_TARGET;
    let bestDist = Infinity;
    for (const player of players) {
      const d = distSq(ex, ey, player.x, player.y);
      if (player.alive && d < bestDist) {
        bestDist = d;
        best = player.index;
      }
    }
    enemies.target[i] = best;
  }
}

/**
 * Finds the enemy nearest to a point within a range. Used by weapons to aim.
 *
 * @param world - The world to search (its spatial hash must be current).
 * @param x - Search centre x.
 * @param y - Search centre y.
 * @param range - Maximum distance.
 * @returns The enemy slot, or -1 when none is in range. Ties go to the lower slot.
 */
export function nearestEnemy(world: World, x: number, y: number, range: number): number {
  const { enemies, hash, queryBuffer } = world;
  const found = hash.query(x, y, range, queryBuffer);
  let best = -1;
  let bestDist = range * range;
  for (let k = 0; k < found; k++) {
    const slot = at(queryBuffer, k);
    const d = distSq(x, y, at(enemies.x, slot), at(enemies.y, slot));
    if (d < bestDist || (d === bestDist && best >= 0 && slot < best)) {
      bestDist = d;
      best = slot;
    }
  }
  return best;
}
