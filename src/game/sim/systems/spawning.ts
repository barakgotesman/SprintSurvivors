import { ENEMY_DEFS, ENEMY_IDS, SCALING, SPAWN, SPAWN_STAGES } from '@/game/content';
import { NO_TARGET } from '../state/pools';
import type { World } from '../state/world';
import type { StepContext } from './context';

/**
 * Seconds between spawns at a given time: `max(0.1, 0.62 - t * 0.0034)`. The pace picks up as the
 * sprint goes on.
 *
 * @param time - Seconds since the run started.
 * @returns The spawn interval in seconds.
 */
export function spawnInterval(time: number): number {
  return Math.max(SPAWN.minInterval, SPAWN.baseInterval - time * SPAWN.decayPerSecond);
}

/**
 * Draws a teammate type from the spawn table for the current time.
 *
 * @param world - The world (supplies the clock and the seeded RNG).
 * @returns An index into `ENEMY_IDS`.
 */
export function pickEnemyKind(world: World): number {
  let stage = SPAWN_STAGES[0];
  for (const candidate of SPAWN_STAGES) {
    if (candidate.fromSeconds <= world.time) {
      stage = candidate;
    }
  }
  let total = 0;
  for (const id of ENEMY_IDS) {
    total += stage?.weights[id] ?? 0;
  }
  let roll = world.rng.next() * total;
  for (let kind = 0; kind < ENEMY_IDS.length; kind++) {
    roll -= stage?.weights[ENEMY_IDS[kind] ?? 'junior'] ?? 0;
    if (roll < 0) {
      return kind;
    }
  }
  return 0;
}

/**
 * Puts a new teammate into the world.
 *
 * @param world - The world to update.
 * @param kind - Index into `ENEMY_IDS`.
 * @param x - Spawn x.
 * @param y - Spawn y.
 * @returns The new slot, or -1 when the pool is full (the spawn is skipped).
 */
export function spawnEnemy(world: World, kind: number, x: number, y: number): number {
  const slot = world.enemies.alloc();
  const def = ENEMY_DEFS[kind];
  if (slot < 0 || !def) {
    return -1;
  }
  const { enemies } = world;
  enemies.kind[slot] = kind;
  enemies.x[slot] = x;
  enemies.y[slot] = y;
  enemies.prevX[slot] = x;
  enemies.prevY[slot] = y;
  // Teammates get tougher the longer the sprint runs.
  enemies.hp[slot] = def.hp * (1 + world.time * SCALING.hpPerSecond);
  enemies.target[slot] = NO_TARGET;
  enemies.knockX[slot] = 0;
  enemies.knockY[slot] = 0;
  enemies.hitCooldown[slot] = 0;
  return slot;
}

/**
 * Picks the spot enemies appear around: the first living player.
 *
 * @param world - The world to read.
 * @returns The x and y of that player, or the origin if everyone is down.
 */
export function spawnCentre(world: World): { x: number; y: number } {
  const player = world.players.find((p) => p.alive);
  return { x: player?.x ?? 0, y: player?.y ?? 0 };
}

/**
 * Spawns enemies on a steady drumbeat, on a ring just outside the view.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function spawningSystem(world: World, ctx: StepContext): void {
  world.spawnTimer -= ctx.dt;
  while (world.spawnTimer <= 0) {
    const centre = spawnCentre(world);
    const angle = world.rng.next() * Math.PI * 2;
    spawnEnemy(
      world,
      pickEnemyKind(world),
      centre.x + Math.cos(angle) * SPAWN.ringRadius,
      centre.y + Math.sin(angle) * SPAWN.ringRadius,
    );
    world.spawnTimer += spawnInterval(world.time);
  }
}
