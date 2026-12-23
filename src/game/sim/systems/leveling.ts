import { XP } from '@/game/content';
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
 * Turns collected story points into levels. Choosing an upgrade for each new level is the
 * progression phase's job; for now a level-up only raises the counter and announces itself.
 *
 * @param world - The world to update.
 */
export function levelingSystem(world: World): void {
  while (world.xp >= xpToNext(world.level)) {
    world.xp -= xpToNext(world.level);
    world.level++;
    world.events.push({ type: 'levelUp', level: world.level });
  }
}
