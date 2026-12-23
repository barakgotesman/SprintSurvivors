import { PICKUP, PLAYER } from '@/game/content';
import { at, distSq } from '@/lib';
import type { PlayerState, World } from '../state/world';
import type { StepContext } from './context';

/**
 * Finds the nearest living player to a point.
 *
 * @param players - All players.
 * @param x - Point x.
 * @param y - Point y.
 * @returns The nearest living player, or undefined if everyone is down. Ties go to the lower index.
 */
function nearestLivingPlayer(
  players: readonly PlayerState[],
  x: number,
  y: number,
): PlayerState | undefined {
  let best: PlayerState | undefined;
  let bestDist = Infinity;
  for (const player of players) {
    const d = distSq(x, y, player.x, player.y);
    if (player.alive && d < bestDist) {
      bestDist = d;
      best = player;
    }
  }
  return best;
}

/**
 * Story points inside a player's pickup radius fly to them and are collected on arrival. Once a
 * point has started flying it keeps flying, so it cannot be dodged out of range by moving away.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function pickupsSystem(world: World, ctx: StepContext): void {
  const { pickups, players, events } = world;
  for (let i = 0; i < pickups.highWater; i++) {
    if (pickups.alive[i] === 0) {
      continue;
    }
    const x = at(pickups.x, i);
    const y = at(pickups.y, i);
    const player = nearestLivingPlayer(players, x, y);
    if (!player) {
      continue;
    }
    const dist = Math.hypot(player.x - x, player.y - y);
    if (dist <= PLAYER.collectRadius) {
      world.xp += at(pickups.value, i);
      events.push({ type: 'pickupCollected', player: player.index, value: at(pickups.value, i) });
      pickups.release(i);
      continue;
    }
    if (dist <= player.pickupRadius) {
      pickups.magnet[i] = 1;
    }
    if (pickups.magnet[i] === 1) {
      const step = Math.min(dist, PICKUP.magnetSpeed * ctx.dt) / dist;
      pickups.x[i] = x + (player.x - x) * step;
      pickups.y[i] = y + (player.y - y) * step;
    }
  }
}
