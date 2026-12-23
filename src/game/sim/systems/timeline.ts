import {
  ENEMY_DEFS,
  ENEMY_IDS,
  LOOT,
  PICKUP_KIND,
  STAGES,
  SURGES,
  TICK_DT,
  stageDef,
} from '@/game/content';
import { at } from '@/lib';
import type { World } from '../state/world';
import { dropPickup } from './loot';
import { pickEnemyKind, spawnOnRing } from './spawning';

/**
 * Drops a ring of enemies around the player, all at once.
 *
 * @param world - The world to update.
 */
function fireSurge(world: World): void {
  for (let n = 0; n < SURGES.count; n++) {
    spawnOnRing(world, pickEnemyKind(world), (n / SURGES.count) * Math.PI * 2);
  }
  world.events.push({ type: 'surge', index: world.surgesFired });
  world.surgesFired++;
}

/**
 * Sends the stage boss in, with an escort ring of regular teammates. If the enemy pool is full the
 * boss waits for the next tick instead of being skipped.
 *
 * @param world - The world to update.
 */
function spawnBoss(world: World): void {
  const stage = stageDef(world.stage);
  const kind = ENEMY_IDS.indexOf(stage.boss);
  // Pick a side of the player with a seeded angle so the entrance is varied but replayable.
  const slot = spawnOnRing(world, kind, world.rng.next() * Math.PI * 2);
  if (slot < 0) {
    return;
  }
  world.bossSpawned = true;
  world.bossSlot = slot;
  world.bossMaxHp = at(world.enemies.hp, slot);
  world.events.push({
    type: 'bossSpawned',
    enemy: stage.boss,
    x: at(world.enemies.x, slot),
    y: at(world.enemies.y, slot),
  });
  for (let n = 0; n < LOOT.bossEscort; n++) {
    spawnOnRing(world, pickEnemyKind(world), (n / LOOT.bossEscort) * Math.PI * 2);
  }
}

/**
 * Moves on to the next stage: every teammate still standing turns into story points that fly to
 * the player (a loot shower), the player gets a coffee break, and the clocks restart in the new room.
 *
 * @param world - The world to update.
 */
function advanceStage(world: World): void {
  const { enemies, projectiles } = world;
  for (let i = 0; i < enemies.highWater; i++) {
    if (enemies.alive[i] === 0) {
      continue;
    }
    const points = ENEMY_DEFS[at(enemies.kind, i)]?.points ?? 1;
    const value = Math.max(1, Math.round(points * stageDef(world.stage).lootMul));
    dropPickup(world, PICKUP_KIND.gem, at(enemies.x, i), at(enemies.y, i), value, 1);
    enemies.release(i);
  }
  for (let i = 0; i < projectiles.highWater; i++) {
    if (projectiles.alive[i] === 1) {
      projectiles.release(i);
    }
  }
  for (const player of world.players) {
    if (player.alive) {
      player.hp = Math.min(player.maxHp, player.hp + player.maxHp * LOOT.stageHeal);
    }
  }
  world.stage++;
  world.stageTick = 0;
  world.stageTime = 0;
  world.bossSpawned = false;
  world.bossDown = false;
  world.bossSlot = -1;
  world.bossMaxHp = 0;
  world.surgesFired = 0;
  world.spawnTimer = LOOT.breather;
  world.events.push({ type: 'stageStarted', stage: world.stage });
}

/**
 * Advances the clocks and fires what is scheduled: surges at each stage's times, the boss when the
 * stage timer runs out, and the move to the next stage once the boss is closed. Clocks are computed
 * as `ticks * TICK_DT` instead of being added up, so they never drift.
 *
 * @param world - The world to update.
 */
export function timelineSystem(world: World): void {
  world.tick++;
  world.stageTick++;
  world.time = world.tick * TICK_DT;
  world.stageTime = world.stageTick * TICK_DT;
  const stage = stageDef(world.stage);
  if (world.bossDown) {
    world.stagesCleared = Math.max(world.stagesCleared, world.stage + 1);
    world.events.push({ type: 'stageCleared', stage: world.stage });
    // The last stage is not followed by another: the run ends in a win (see `runEndSystem`).
    if (world.stage < STAGES.length - 1) {
      advanceStage(world);
    }
    return;
  }
  const next = stage.surgeTimes[world.surgesFired];
  if (!world.bossSpawned && next !== undefined && world.stageTime >= next) {
    fireSurge(world);
  }
  if (!world.bossSpawned && world.stageTime >= stage.seconds) {
    spawnBoss(world);
  }
}
