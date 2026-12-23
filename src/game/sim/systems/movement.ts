import type { World } from '../state/world';
import type { StepContext } from './context';

/**
 * Moves living players along their intent. (Physics-driven players are corrected afterwards at the
 * physics sync step.)
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function movementSystem(world: World, ctx: StepContext): void {
  for (const player of world.players) {
    if (!player.alive) {
      continue;
    }
    player.x += player.intentX * player.speed * ctx.dt;
    player.y += player.intentY * player.speed * ctx.dt;
  }
}
