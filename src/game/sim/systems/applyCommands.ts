import type { World } from '../state/world';
import type { StepContext } from './context';

/**
 * Applies this tick's commands. A command for a player that does not exist is ignored rather than
 * thrown, because input devices can briefly outlive a run.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the commands.
 */
export function applyCommandsSystem(world: World, ctx: StepContext): void {
  for (const command of ctx.commands) {
    if (command.type !== 'setIntent') {
      continue;
    }
    const player = world.players[command.playerIndex];
    if (!player) {
      continue;
    }
    // Diagonals must not be faster than straight lines, so cap the vector at length 1.
    const length = Math.hypot(command.x, command.y);
    const scale = length > 1 ? 1 / length : 1;
    player.intentX = command.x * scale;
    player.intentY = command.y * scale;
  }
}
