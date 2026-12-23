import { STAGES } from '@/game/content';
import type { World } from '../state/world';

/**
 * Ends the run: lost when every player is down, won when the boss of the last stage is closed.
 * After this the sim stops stepping.
 *
 * @param world - The world to update.
 */
export function runEndSystem(world: World): void {
  if (world.players.every((player) => !player.alive)) {
    world.outcome = 'lost';
  } else if (world.stage >= STAGES.length - 1 && world.bossDown) {
    world.outcome = 'won';
  } else {
    return;
  }
  world.events.push({ type: 'runEnded', result: world.outcome, time: world.time });
}
