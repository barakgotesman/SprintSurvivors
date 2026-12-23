/** Simulation ticks per second. The sim always steps at this fixed rate. */
export const SIM_HZ = 60;
/** Seconds per tick. */
export const TICK_DT = 1 / SIM_HZ;

/** Starting player numbers (CLAUDE.md section 9). Distances are world units, times seconds. */
export const PLAYER = {
  maxHp: 100,
  speed: 7,
  /** Seconds of immunity after taking a hit. */
  invulnSeconds: 0.4,
  /** Body radius used for contact with teammates. */
  radius: 0.6,
  /** Story points inside this distance start flying toward the player. */
  pickupRadius: 5,
  /** Story points inside this distance are collected. */
  collectRadius: 0.8,
} as const;

/** XP needed for the next level is `base + level * perLevel` story points. */
export const XP = { base: 3, perLevel: 2.2 } as const;

/** Enemy spawn pacing: `max(minInterval, baseInterval - t * decayPerSecond)` seconds apart. */
export const SPAWN = {
  baseInterval: 0.62,
  decayPerSecond: 0.0034,
  minInterval: 0.1,
  /** Distance from the player where new enemies appear, just outside the view. */
  ringRadius: 16,
} as const;

/**
 * Enemies get tougher as a stage goes on: HP x (1 + t * hpPerSecond), speed x (speedBase + t *
 * speedPerSecond), where t is seconds since the stage began. Each stage then applies its own
 * multipliers on top (see `stages.ts`).
 */
export const SCALING = {
  hpPerSecond: 1 / 150,
  speedBase: 0.92,
  speedPerSecond: 1 / 480,
} as const;

/** Surges drop a ring of this many enemies around the player at each stage's surge times. */
export const SURGES = { count: 20 } as const;

/**
 * Steering: how hard teammates shove each other apart so the swarm does not stack into one blob.
 * `maxNeighbors` caps how many neighbours each enemy looks at, which keeps a packed crowd at
 * O(n) instead of O(n squared).
 */
export const SEPARATION = { strength: 6, maxPush: 4, maxNeighbors: 24 } as const;

/** Story points drift toward the player once magnetized. */
export const PICKUP = { magnetSpeed: 14 } as const;

/** Fixed pool sizes. A full pool means spawns or drops are skipped, never reallocated. */
export const CAPACITY = { enemies: 512, projectiles: 512, pickups: 1536 } as const;

/** Spatial hash grid: cell size in world units and bucket count (a power of two). */
export const SPATIAL = { cellSize: 2, buckets: 4096 } as const;

/** Upgrade choices (the Sprint Retro). */
export const UPGRADES = {
  /** How many cards are offered at each level-up. */
  choicesPerLevel: 3,
  /** Most weapons and most passives a player can hold. */
  maxWeapons: 6,
  maxPassives: 6,
  /** Offer weights: upgrading something owned is a little more likely than a new item. */
  ownedWeight: 3,
  newWeight: 2,
  /** Fraction of max HP restored when Espresso is picked. */
  espressoHeal: 0.3,
} as const;

/** Combat details shared by several weapons. */
export const COMBAT = {
  /** Seconds before the same teammate can be hit by an orbiting body again. */
  orbitHitInterval: 0.35,
  /** Knockback speed decays like this per second (higher stops sooner). */
  knockbackDecay: 6,
  /** Seconds for the Unit Tests shield to recharge one charge. */
  shieldRecharge: 12,
  /** Damage reduction can never exceed this fraction. */
  maxDamageReduction: 0.6,
} as const;
