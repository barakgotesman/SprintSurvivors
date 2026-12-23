import { at } from '@/lib';
import { ENEMY_DEFS, ENEMY_IDS } from '@/game/content';
import type { World } from '../state/world';
import { dropLoot } from './loot';

/**
 * Closes the task of every teammate at zero HP: removes it, announces the kill, and drops loot
 * where it stood (see `dropLoot`). Closing a stage boss marks the stage as cleared; the timeline
 * moves on to the next one. If the pickup pool is full a drop is skipped rather than reallocated.
 *
 * @param world - The world to update.
 */
export function deathsSystem(world: World): void {
  const { enemies, events } = world;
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
    if (ENEMY_DEFS[kind]?.boss) {
      world.bossDown = true;
      world.bossSlot = -1;
    }
    dropLoot(world, kind, x, y);
  }
}
