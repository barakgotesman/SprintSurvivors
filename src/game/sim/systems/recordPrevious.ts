import { at } from '@/lib';
import type { World } from '../state/world';

/**
 * Saves every position before this tick moves anything, so the renderer can interpolate between
 * 60 Hz ticks on 120 Hz and 144 Hz displays.
 *
 * @param world - The world to update.
 */
export function recordPreviousSystem(world: World): void {
  for (const player of world.players) {
    player.prevX = player.x;
    player.prevY = player.y;
  }
  const { enemies, projectiles, pickups } = world;
  for (let i = 0; i < enemies.highWater; i++) {
    enemies.prevX[i] = at(enemies.x, i);
    enemies.prevY[i] = at(enemies.y, i);
  }
  for (let i = 0; i < projectiles.highWater; i++) {
    projectiles.prevX[i] = at(projectiles.x, i);
    projectiles.prevY[i] = at(projectiles.y, i);
  }
  for (let i = 0; i < pickups.highWater; i++) {
    pickups.prevX[i] = at(pickups.x, i);
    pickups.prevY[i] = at(pickups.y, i);
  }
}
