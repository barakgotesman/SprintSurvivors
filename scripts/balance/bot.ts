import { at } from '@/lib';
import type { Policy } from '@/game/sim';

/** Teammates closer than this push the bot away. */
const DANGER_RADIUS = 6;
/** Story points closer than this attract the bot a little. */
const PICKUP_RADIUS = 8;
/** How strongly story points pull compared with how strongly teammates push. */
const PICKUP_PULL = 0.15;
/** Softens the push so a teammate at distance zero does not produce infinity. */
const PUSH_SOFTENING = 0.5;

/**
 * A simple bot that walks away from crowds and drifts toward nearby story points. It is not clever:
 * it exists to check that a careful player survives longer than a stationary one, and to give the
 * headless runner something to drive.
 *
 * @param sim - The simulation to read.
 * @returns A move command for player 0, or nothing if that player is down.
 */
export const crowdAvoider: Policy = (sim) => {
  const { world } = sim;
  const player = world.players[0];
  if (!player?.alive) {
    return [];
  }
  const { enemies, pickups } = world;
  let fx = 0;
  let fy = 0;
  for (let i = 0; i < enemies.highWater; i++) {
    if (enemies.alive[i] === 0) {
      continue;
    }
    const dx = player.x - at(enemies.x, i);
    const dy = player.y - at(enemies.y, i);
    const d2 = dx * dx + dy * dy;
    if (d2 < DANGER_RADIUS * DANGER_RADIUS) {
      const push = 1 / (d2 + PUSH_SOFTENING);
      fx += dx * push;
      fy += dy * push;
    }
  }
  for (let i = 0; i < pickups.highWater; i++) {
    if (pickups.alive[i] === 0) {
      continue;
    }
    const dx = at(pickups.x, i) - player.x;
    const dy = at(pickups.y, i) - player.y;
    const d = Math.hypot(dx, dy);
    if (d > 0 && d < PICKUP_RADIUS) {
      fx += (dx / d) * PICKUP_PULL;
      fy += (dy / d) * PICKUP_PULL;
    }
  }
  const length = Math.hypot(fx, fy);
  if (length === 0) {
    return [];
  }
  return [{ type: 'setIntent', playerIndex: 0, x: fx / length, y: fy / length }];
};
