import { CAPACITY, PLAYER, SEPARATION, SPATIAL, STARTING_WEAPON } from '@/game/content';
import type { WeaponId } from '@/game/content';
import { Rng } from '@/lib';
import type { SimEvent } from '../events';
import { EnemyPool, PickupPool, ProjectilePool } from './pools';
import { SpatialHash } from './spatialHash';

/** A weapon a player owns and its running timer. */
export interface WeaponSlot {
  readonly id: WeaponId;
  /** Starts at 1. */
  level: number;
  /** Seconds until the next volley; at or below zero means ready. */
  cooldown: number;
}

/**
 * One player. There are only one or two, so these are ordinary objects updated in place; the
 * thousands of entities live in the pools instead.
 */
export interface PlayerState {
  readonly index: number;
  alive: boolean;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  hp: number;
  maxHp: number;
  speed: number;
  /** Desired movement direction, length at most 1. */
  intentX: number;
  intentY: number;
  /** Seconds of hit immunity left. */
  invuln: number;
  pickupRadius: number;
  weapons: WeaponSlot[];
}

/** Whether the run is still going, and how it ended. */
export type Outcome = 'running' | 'won' | 'lost';

/** Everything the simulation knows. Systems mutate it in place, in the order set by the pipeline. */
export interface World {
  readonly seed: number;
  /** Ticks simulated so far. */
  tick: number;
  /** Seconds simulated so far (`tick * TICK_DT`, never accumulated, so it cannot drift). */
  time: number;
  readonly rng: Rng;
  readonly players: PlayerState[];
  readonly enemies: EnemyPool;
  readonly projectiles: ProjectilePool;
  readonly pickups: PickupPool;
  readonly hash: SpatialHash;
  /** Reusable result buffer for spatial queries (one query at a time). */
  readonly queryBuffer: Int32Array;
  /** Small buffer for separation queries: its size is the neighbour cap. */
  readonly neighborBuffer: Int32Array;
  /** Story points toward the next level. */
  xp: number;
  level: number;
  /** Seconds until the next enemy spawns. */
  spawnTimer: number;
  /** How many scheduled surges have fired. */
  surgesFired: number;
  outcome: Outcome;
  /** Events from the current tick; cleared at the start of the next one. */
  readonly events: SimEvent[];
}

/** Options for a new run. */
export interface SimConfig {
  /** Seed for every random choice in the run. */
  readonly seed: number;
  /** One or two players. Defaults to one. */
  readonly playerCount?: number;
}

/** Spacing between two players at the start of a co-op run. */
const COOP_START_SPACING = 1.5;

/**
 * Builds a player at a starting position with the starting weapon.
 *
 * @param index - Player index (0 or 1).
 * @param x - Starting x.
 * @param y - Starting y.
 * @returns The new player state.
 */
function createPlayer(index: number, x: number, y: number): PlayerState {
  return {
    index,
    alive: true,
    x,
    y,
    prevX: x,
    prevY: y,
    hp: PLAYER.maxHp,
    maxHp: PLAYER.maxHp,
    speed: PLAYER.speed,
    intentX: 0,
    intentY: 0,
    invuln: 0,
    pickupRadius: PLAYER.pickupRadius,
    weapons: [{ id: STARTING_WEAPON, level: 1, cooldown: 0 }],
  };
}

/**
 * Creates a fresh world for a run.
 *
 * @param config - Seed and player count.
 * @returns A world at tick 0 with players placed and empty pools.
 */
export function createWorld(config: SimConfig): World {
  const playerCount = config.playerCount ?? 1;
  const players: PlayerState[] = [];
  for (let i = 0; i < playerCount; i++) {
    const offset = (i - (playerCount - 1) / 2) * COOP_START_SPACING;
    players.push(createPlayer(i, offset, 0));
  }
  return {
    seed: config.seed,
    tick: 0,
    time: 0,
    rng: new Rng(config.seed),
    players,
    enemies: new EnemyPool(CAPACITY.enemies),
    projectiles: new ProjectilePool(CAPACITY.projectiles),
    pickups: new PickupPool(CAPACITY.pickups),
    hash: new SpatialHash(CAPACITY.enemies, SPATIAL.cellSize, SPATIAL.buckets),
    queryBuffer: new Int32Array(CAPACITY.enemies),
    neighborBuffer: new Int32Array(SEPARATION.maxNeighbors),
    xp: 0,
    level: 1,
    spawnTimer: 0,
    surgesFired: 0,
    outcome: 'running',
    events: [],
  };
}
