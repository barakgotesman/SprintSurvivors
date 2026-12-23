import { XP } from '@/game/content';
import { offerPending } from '../choices';
import type { World } from '../state/world';

/**
 * Story points needed to climb from a level to the next (CLAUDE.md section 9).
 *
 * @param level - The current level, starting at 1.
 * @returns Points required for the next level.
 */
export function xpToNext(level: number): number {
  return XP.base + level * XP.perLevel;
}

/**
 * Turns collected story points into levels. Each new level queues a Sprint Retro: cards are drawn
 * and the sim holds (see `step`) until the player picks one.
 *
 * @param world - The world to update.
 */
export function levelingSystem(world: World): void {
  while (world.xp >= xpToNext(world.level)) {
    world.xp -= xpToNext(world.level);
    world.level++;
    world.pendingLevels++;
    world.events.push({ type: 'levelUp', level: world.level });
  }
  offerPending(world);
}
