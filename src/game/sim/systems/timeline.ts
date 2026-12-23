import { SPAWN, SURGES, TICK_DT } from '@/game/content';
import type { World } from '../state/world';
import { pickEnemyKind, spawnCentre, spawnEnemy } from './spawning';

/**
 * Drops a ring of enemies around the player, all at once.
 *
 * @param world - The world to update.
 */
function fireSurge(world: World): void {
  const centre = spawnCentre(world);
  for (let n = 0; n < SURGES.count; n++) {
    const angle = (n / SURGES.count) * Math.PI * 2;
    spawnEnemy(
      world,
      pickEnemyKind(world),
      centre.x + Math.cos(angle) * SPAWN.ringRadius,
      centre.y + Math.sin(angle) * SPAWN.ringRadius,
    );
  }
  world.events.push({ type: 'surge', index: world.surgesFired });
  world.surgesFired++;
}

/**
 * Advances the clock and fires scheduled events (surges at fixed times). The clock is computed as
 * `tick * TICK_DT` instead of being added up, so it never drifts.
 *
 * @param world - The world to update.
 */
export function timelineSystem(world: World): void {
  world.tick++;
  world.time = world.tick * TICK_DT;
  const next = SURGES.times[world.surgesFired];
  if (next !== undefined && world.time >= next) {
    fireSurge(world);
  }
}
