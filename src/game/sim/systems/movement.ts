import type { World } from '../state/world';
import { arenaHalf, clampToRoom } from './arena';
import type { StepContext } from './context';

/**
 * Moves living players along their intent, inside the walls of the current room. (Physics-driven players are corrected afterwards at the
 * physics sync step.)
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function movementSystem(world: World, ctx: StepContext): void {
  const half = arenaHalf(world);
  for (const player of world.players) {
    if (!player.alive) {
      continue;
    }
    // The walls of the room stop the player.
    player.x = clampToRoom(player.x + player.intentX * player.speed * ctx.dt, half);
    player.y = clampToRoom(player.y + player.intentY * player.speed * ctx.dt, half);
  }
}
