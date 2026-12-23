import { HASH_START, at, hashFloat, hashWord } from '@/lib';
import type { World } from './state/world';

/**
 * Folds every player's state into a hash.
 *
 * @param start - The running hash.
 * @param world - The world to read.
 * @returns The new hash.
 */
function hashPlayers(start: number, world: World): number {
  let h = start;
  for (const player of world.players) {
    h = hashWord(h, player.alive ? 1 : 0);
    h = hashFloat(hashFloat(h, player.x), player.y);
    h = hashFloat(hashFloat(h, player.hp), player.invuln);
    for (const slot of player.weapons) {
      h = hashFloat(hashFloat(hashWord(h, slot.level), slot.cooldown), slot.phase);
    }
    for (const level of player.passives) {
      h = hashWord(h, level);
    }
    h = hashWord(h, player.shield);
  }
  return h;
}

/**
 * Folds the pooled entities into a hash, in slot order. Dead slots count only as "dead", so stale
 * leftover values in freed slots cannot affect the result.
 *
 * @param start - The running hash.
 * @param world - The world to read.
 * @returns The new hash.
 */
function hashPools(start: number, world: World): number {
  let h = start;
  const { enemies, projectiles, pickups } = world;
  for (let i = 0; i < enemies.highWater; i++) {
    const alive = at(enemies.alive, i);
    h = hashWord(h, alive);
    if (alive === 1) {
      h = hashWord(h, at(enemies.kind, i));
      h = hashFloat(hashFloat(hashFloat(h, at(enemies.x, i)), at(enemies.y, i)), at(enemies.hp, i));
    }
  }
  for (let i = 0; i < projectiles.highWater; i++) {
    const alive = at(projectiles.alive, i);
    h = hashWord(h, alive);
    if (alive === 1) {
      h = hashFloat(hashFloat(h, at(projectiles.x, i)), at(projectiles.y, i));
      h = hashFloat(h, at(projectiles.life, i));
    }
  }
  for (let i = 0; i < pickups.highWater; i++) {
    const alive = at(pickups.alive, i);
    h = hashWord(h, alive);
    if (alive === 1) {
      h = hashFloat(
        hashFloat(hashWord(h, at(pickups.kind, i)), at(pickups.x, i)),
        at(pickups.y, i),
      );
    }
  }
  return h;
}

/**
 * Fingerprint of the whole simulation. Two runs with the same seed and commands must produce the
 * same hash at every tick; the golden-replay test uses this to catch accidental nondeterminism.
 *
 * @param world - The world to fingerprint.
 * @returns An unsigned 32-bit hash.
 */
export function stateHash(world: World): number {
  let h = hashWord(HASH_START, world.tick);
  h = hashWord(h, world.rng.state);
  h = hashFloat(hashFloat(h, world.xp), world.level);
  h = hashWord(h, world.surgesFired);
  h = hashWord(hashWord(h, world.stage), world.stageTick);
  h = hashWord(hashWord(h, world.bossSpawned ? 1 : 0), world.bossDown ? 1 : 0);
  h = hashWord(hashWord(h, world.pendingLevels), world.choices.length);
  h = hashWord(h, world.outcome === 'running' ? 0 : 1);
  return hashPools(hashPlayers(h, world), world);
}
