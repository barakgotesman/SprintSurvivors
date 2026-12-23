/** Kinds of pickup on the floor. A pickup's index here is its compact `kind` in the sim pool. */
export const PICKUP_KIND_IDS = ['gem', 'coffee', 'magnet', 'chest'] as const;

/** A pickup kind name. */
export type PickupKindId = (typeof PICKUP_KIND_IDS)[number];

/** Index of each pickup kind in the pool. */
export const PICKUP_KIND = { gem: 0, coffee: 1, magnet: 2, chest: 3 } as const;

/** What closing a task can drop besides story points. All rolls use the seeded RNG. */
export const LOOT = {
  /** Chance that a regular teammate also drops a coffee (heals). */
  coffeeChance: 0.03,
  /** Chance that a regular teammate also drops a magnet (pulls every pickup to you). */
  magnetChance: 0.014,
  /** Fraction of max HP a coffee restores. */
  coffeeHeal: 0.25,
  /** Teammates worth this many points or more drop several gems instead of one. */
  toughPoints: 3,
  /** Gems from a tough teammate (a Manager) and from a boss. */
  toughGemCount: 3,
  bossGemCount: 16,
  /** Gems scatter this far from where the teammate fell; a boss scatters wider. */
  scatter: 1.1,
  bossScatter: 3,
  bossCoffeeScatter: 1.5,
  /** Level-ups a chest grants: a free Sprint Retro pick. */
  chestLevels: 1,
  /** Fraction of max HP restored when a new stage begins (a coffee break between rooms). */
  stageHeal: 0.4,
  /** Seconds of calm after a stage begins before teammates start arriving. */
  breather: 2,
  /** Teammates that arrive together with a boss. */
  bossEscort: 10,
} as const;
