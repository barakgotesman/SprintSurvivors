import { at } from '@/lib';
import { ENEMY_DEFS, ENEMY_IDS } from '@/game/content';
import type { World } from '../state/world';

/**
 * Closes the task of every teammate at zero HP: removes it, announces the kill, and drops story
 * points where it stood. If the pickup pool is full the drop is skipped rather than reallocated.
 *
 * @param world - The world to update.
 */
export function deathsSystem(world: World): void {
  const { enemies, pickups, events } = world;
  for (let i = 0; i < enemies.highWater; i++) {
    if (enemies.alive[i] === 0 || at(enemies.hp, i) > 0) {
      continue;
    }
    const kind = at(enemies.kind, i);
    const x = at(enemies.x, i);
    const y = at(enemies.y, i);
    enemies.release(i);
    const enemy = ENEMY_IDS[kind];
    if (enemy) {
      events.push({ type: 'enemyKilled', enemy, x, y });
    }
    const drop = pickups.alloc();
    if (drop >= 0) {
      pickups.x[drop] = x;
      pickups.y[drop] = y;
      pickups.prevX[drop] = x;
      pickups.prevY[drop] = y;
      pickups.value[drop] = ENEMY_DEFS[kind]?.points ?? 0;
      pickups.magnet[drop] = 0;
    }
  }
}
