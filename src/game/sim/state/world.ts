import { CAPACITY, LOOT, PLAYER, SEPARATION, SPATIAL, STARTING_WEAPON } from '@/game/content';
import type { PassiveId, WeaponId } from '@/game/content';
import { PASSIVE_IDS } from '@/game/content';
import { Rng } from '@/lib';
import type { SimEvent } from '../events';
import { EnemyPool, PickupPool, ProjectilePool } from './pools';
import { SpatialHash } from './spatialHash';

/** A weapon a player owns and its running state. */
export interface WeaponSlot {
  readonly id: WeaponId;
  /** Starts at 1. */
  level: number;
  /** Seconds until the next volley or blast; at or below zero means ready. */
  cooldown: number;
  /** Angle in radians of the first orbiting body (orbit weapons only). */
  phase: number;
}

/** The player's stat multipliers, worked out from their passives. */
export interface PlayerStats {
  /** Multiplier on how fast weapons recharge (1 = normal). */
  readonly fireRate: number;
  /** Multiplier on all weapon damage. */
  readonly damage: number;
  /** Extra projectiles per volley for projectile weapons. */
  readonly extraProjectiles: number;
  /** Fraction of contact damage ignored, 0 to 0.6. */
  readonly damageReduction: number;
  /** Multiplier on movement speed. */
  readonly speed: number;
  /** Multiplier on the pickup radius. */
  readonly pickupRadius: number;
  /** Extra max HP. */
  readonly maxHpBonus: number;
  /** Most hits the shield can absorb before it needs to recharge. */
  readonly shieldCharges: number;
}

/** One card offered in the Sprint Retro. */
export interface UpgradeChoice {
  readonly kind: 'weapon' | 'passive';
  /** A key of `WEAPONS` or `PASSIVES`. */
  readonly id: string;
  /** The level the item will have once chosen (1 means a new item). */
  readonly level: number;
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
  /** Level of each passive, indexed like `PASSIVE_IDS` (0 = not owned). */
  passives: number[];
  stats: PlayerStats;
  /** Hits the shield can still absorb, its maximum, and seconds until the next recharge. */
  shield: number;
  shieldMax: number;
  shieldTimer: number;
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
  /** A second full-size buffer for queries made while the first is still being read. */
  readonly scratchBuffer: Int32Array;
  /** Story points toward the next level. */
  xp: number;
  level: number;
  /** Cards waiting for a pick. While this is not empty the sim is paused. */
  choices: UpgradeChoice[];
  /** Levels gained that have not been offered yet (a big pickup can skip several levels). */
  pendingLevels: number;
  /** Seconds until the next enemy spawns. */
  spawnTimer: number;
  /** Zero-based index of the stage being played. */
  stage: number;
  /** Ticks and seconds since the current stage began (the clock for waves, scaling and the boss). */
  stageTick: number;
  stageTime: number;
  /** True once this stage's boss has walked in, and once it has been closed. */
  bossSpawned: boolean;
  bossDown: boolean;
  /** Pool slot of the living boss, or -1. */
  bossSlot: number;
  /** The boss's HP when it spawned, for the HUD's health bar. */
  bossMaxHp: number;
  /** Stages whose boss has been closed. */
  stagesCleared: number;
  /** How many of this stage's scheduled surges have fired. */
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

/** Stats of a player with no passives. */
export const BASE_STATS: PlayerStats = {
  fireRate: 1,
  damage: 1,
  extraProjectiles: 0,
  damageReduction: 0,
  speed: 1,
  pickupRadius: 1,
  maxHpBonus: 0,
  shieldCharges: 0,
};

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
    weapons: [{ id: STARTING_WEAPON, level: 1, cooldown: 0, phase: 0 }],
    passives: PASSIVE_IDS.map(() => 0),
    stats: BASE_STATS,
    shield: 0,
    shieldMax: 0,
    shieldTimer: 0,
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
    scratchBuffer: new Int32Array(CAPACITY.enemies),
    xp: 0,
    level: 1,
    choices: [],
    pendingLevels: 0,
    spawnTimer: LOOT.breather,
    stage: 0,
    stageTick: 0,
    stageTime: 0,
    bossSpawned: false,
    bossDown: false,
    bossSlot: -1,
    bossMaxHp: 0,
    stagesCleared: 0,
    surgesFired: 0,
    outcome: 'running',
    events: [],
  };
}

/** A passive id type re-exported for modules that index `PlayerState.passives` by name. */
export type { PassiveId };
