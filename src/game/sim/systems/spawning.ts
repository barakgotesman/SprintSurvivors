import { ENEMY_DEFS, ENEMY_IDS, SCALING, SPAWN, stageDef } from '@/game/content';
import { NO_TARGET } from '../state/pools';
import type { World } from '../state/world';
import { arenaHalf, clampToRoom } from './arena';
import type { StepContext } from './context';

/** While a boss is alive the regular spawn interval is stretched by this much. */
const BOSS_SPAWN_SLOWDOWN = 1.8;

/**
 * Seconds between spawns at a given time into a stage: `max(0.1, 0.62 - t * 0.0034)`. The pace
 * picks up as the stage goes on (each stage then scales it by its own `spawnScale`).
 *
 * @param time - Seconds since the stage began.
 * @returns The spawn interval in seconds.
 */
export function spawnInterval(time: number): number {
  return Math.max(SPAWN.minInterval, SPAWN.baseInterval - time * SPAWN.decayPerSecond);
}

/**
 * Draws a teammate type from the current stage's spawn table. Bosses are never drawn here: they
 * walk in on their own when the stage timer runs out.
 *
 * @param world - The world (supplies the stage and the seeded RNG).
 * @returns An index into ENEMY_IDS.
 */
export function pickEnemyKind(world: World): number {
  const { weights } = stageDef(world.stage);
  let total = 0;
  for (const id of ENEMY_IDS) {
    total += weights[id] ?? 0;
  }
  let roll = world.rng.next() * total;
  for (let kind = 0; kind < ENEMY_IDS.length; kind++) {
    roll -= weights[ENEMY_IDS[kind] ?? 'junior'] ?? 0;
    if (roll < 0) {
      return kind;
    }
  }
  return 0;
}

/**
 * Puts a new teammate on the ring around the player, just outside the view. A point that falls
 * outside the room (the player is near a wall) slides to the inside edge of the wall.
 *
 * @param world - The world to update.
 * @param kind - Index into ENEMY_IDS.
 * @param angle - Angle around the spawn centre, in radians.
 * @returns The new slot, or -1 when the pool is full.
 */
export function spawnOnRing(world: World, kind: number, angle: number): number {
  const centre = spawnCentre(world);
  const half = arenaHalf(world);
  return spawnEnemy(
    world,
    kind,
    clampToRoom(centre.x + Math.cos(angle) * SPAWN.ringRadius, half),
    clampToRoom(centre.y + Math.sin(angle) * SPAWN.ringRadius, half),
  );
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
  // Each stage is tougher than the last, and within a stage teammates harden as it goes on. A boss
  // keeps its listed health (already sized for its stage), so the fight is the same length however
  // slowly the stage was cleared.
  const stage = stageDef(world.stage);
  enemies.hp[slot] = def.boss
    ? def.hp
    : def.hp * stage.hpMul * (1 + world.stageTime * SCALING.hpPerSecond);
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
    spawnOnRing(world, pickEnemyKind(world), world.rng.next() * Math.PI * 2);
    // A boss fight thins out the regular stream so the boss is the main event.
    const bossPace = world.bossSpawned && !world.bossDown ? BOSS_SPAWN_SLOWDOWN : 1;
    world.spawnTimer +=
      spawnInterval(world.stageTime) * stageDef(world.stage).spawnScale * bossPace;
  }
}
