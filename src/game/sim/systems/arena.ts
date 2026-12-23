import { stageDef } from '@/game/content';
import { clamp } from '@/lib';
import type { World } from '../state/world';

/** Distance kept between a player and the wall, so the body does not sink into it. */
const WALL_MARGIN = 0.6;
/** The same for teammates, who are allowed a little closer. */
export const ENEMY_WALL_MARGIN = 0.3;

/**
 * Half the side length of the current stage's room.
 *
 * @param world - The world to read.
 * @returns World units from the room's centre to each wall.
 */
export function arenaHalf(world: World): number {
  return stageDef(world.stage).arenaHalf;
}

/**
 * Keeps a coordinate inside the room (the room is a square centred on the origin).
 *
 * @param value - A world x or y.
 * @param half - Half the room's side length.
 * @param margin - Extra distance to stay clear of the wall.
 * @returns The coordinate, pulled back inside if it was past a wall.
 */
export function clampToRoom(value: number, half: number, margin: number = WALL_MARGIN): number {
  return clamp(value, -half + margin, half - margin);
}
