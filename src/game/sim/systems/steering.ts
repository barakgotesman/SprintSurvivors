import { at } from '@/lib';
import {
  COMBAT,
  ENEMY_DEFS,
  MAX_ENEMY_RADIUS,
  PLAYER,
  SCALING,
  SEPARATION,
  stageDef,
} from '@/game/content';
import { NO_TARGET } from '../state/pools';
import type { World } from '../state/world';
import { ENEMY_WALL_MARGIN, arenaHalf, clampToRoom } from './arena';
import type { StepContext } from './context';

/** Below this, a distance is treated as zero to avoid dividing by it. */
const EPSILON = 1e-6;

/** Reusable output of `separation`, so the hot loop allocates nothing. */
const push = new Float32Array(2);

/**
 * Computes how hard neighbours shove one enemy away, so the swarm spreads out instead of stacking.
 * Writes the result into the shared `push` array.
 *
 * @param world - The world (its spatial hash must be current).
 * @param slot - The enemy being pushed.
 */
function separation(world: World, slot: number): void {
  const { enemies, hash, neighborBuffer: queryBuffer } = world;
  const x = at(enemies.x, slot);
  const y = at(enemies.y, slot);
  const radius = ENEMY_DEFS[at(enemies.kind, slot)]?.radius ?? 0;
  const found = hash.query(x, y, radius + MAX_ENEMY_RADIUS, queryBuffer);
  let px = 0;
  let py = 0;
  for (let k = 0; k < found; k++) {
    const other = at(queryBuffer, k);
    if (other === slot || enemies.alive[other] === 0) {
      continue;
    }
    const dx = x - at(enemies.x, other);
    const dy = y - at(enemies.y, other);
    const minDist = radius + (ENEMY_DEFS[at(enemies.kind, other)]?.radius ?? 0);
    // Compare squared distances first: most candidates are not overlapping, so skip the square root.
    const d2 = dx * dx + dy * dy;
    if (d2 >= minDist * minDist) {
      continue;
    }
    const dist = Math.sqrt(d2);
    if (dist < EPSILON) {
      // Exactly stacked: split along x by slot order so the result is deterministic.
      px += slot < other ? -minDist : minDist;
      continue;
    }
    const overlap = (minDist - dist) / dist;
    px += dx * overlap;
    py += dy * overlap;
  }
  const length = Math.sqrt(px * px + py * py) * SEPARATION.strength;
  const scale = length > SEPARATION.maxPush ? SEPARATION.maxPush / length : 1;
  push[0] = px * SEPARATION.strength * scale;
  push[1] = py * SEPARATION.strength * scale;
}

/**
 * Moves one enemy by its chase velocity, the separation push and any knockback, then lets the
 * knockback fade out and the orbit hit cooldown tick down.
 *
 * @param world - The world to update.
 * @param slot - The enemy slot.
 * @param vx - Chase velocity x.
 * @param vy - Chase velocity y.
 * @param dt - Seconds per tick.
 * @param half - Half the room size, for the wall clamp.
 */
function moveEnemy(
  world: World,
  slot: number,
  vx: number,
  vy: number,
  dt: number,
  half: number,
): void {
  const { enemies } = world;
  const knockX = at(enemies.knockX, slot);
  const knockY = at(enemies.knockY, slot);
  // Walls stop teammates too, so knockback cannot shove anyone out of the room.
  enemies.x[slot] = clampToRoom(
    at(enemies.x, slot) + (vx + at(push, 0) + knockX) * dt,
    half,
    ENEMY_WALL_MARGIN,
  );
  enemies.y[slot] = clampToRoom(
    at(enemies.y, slot) + (vy + at(push, 1) + knockY) * dt,
    half,
    ENEMY_WALL_MARGIN,
  );
  // The shove fades out on its own, so a hit teammate slides a short way and then resumes.
  const fade = Math.max(0, 1 - COMBAT.knockbackDecay * dt);
  enemies.knockX[slot] = knockX * fade;
  enemies.knockY[slot] = knockY * fade;
}

/**
 * Moves every enemy toward its target player, stopping at touching distance, plus separation from
 * neighbours. This is plain steering, not physics, which is what keeps 300+ enemies cheap.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function steeringSystem(world: World, ctx: StepContext): void {
  const { enemies, players, stageTime } = world;
  // Enemies speed up the longer a stage runs, and each stage starts faster than the last.
  const speedScale =
    (SCALING.speedBase + stageTime * SCALING.speedPerSecond) * stageDef(world.stage).speedMul;
  const half = arenaHalf(world);
  for (let i = 0; i < enemies.highWater; i++) {
    if (enemies.alive[i] === 0) {
      continue;
    }
    enemies.hitCooldown[i] = Math.max(0, at(enemies.hitCooldown, i) - ctx.dt);
    if (enemies.target[i] === NO_TARGET) {
      continue;
    }
    const player = players[at(enemies.target, i)];
    const def = ENEMY_DEFS[at(enemies.kind, i)];
    if (!player || !def) {
      continue;
    }
    const dx = player.x - at(enemies.x, i);
    const dy = player.y - at(enemies.y, i);
    const dist = Math.sqrt(dx * dx + dy * dy);
    let vx = 0;
    let vy = 0;
    if (dist > def.radius + PLAYER.radius && dist > EPSILON) {
      const speed = (def.speed * speedScale) / dist;
      vx = dx * speed;
      vy = dy * speed;
    }
    separation(world, i);
    moveEnemy(world, i, vx, vy, ctx.dt, half);
  }
}
