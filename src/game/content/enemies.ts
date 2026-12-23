import type { EnemyDef } from './types';

/**
 * The teammates. Numbers are first-pass guesses tuned against the headless bot in a later phase.
 * Player speed is 7 units/s, so even the fastest teammate can be outrun.
 */
export const ENEMIES = {
  junior: { nameKey: 'junior', hp: 30, speed: 2.6, radius: 0.5, contactDamage: 5, points: 1 },
  pm: { nameKey: 'pm', hp: 30, speed: 3.6, radius: 0.45, contactDamage: 6, points: 1 },
  sales: { nameKey: 'sales', hp: 15, speed: 5.2, radius: 0.35, contactDamage: 5, points: 1 },
  manager: { nameKey: 'manager', hp: 140, speed: 1.6, radius: 0.85, contactDamage: 12, points: 3 },
} as const satisfies Record<string, EnemyDef>;

/** Id of a teammate type, derived from the data so a new entry gets a type for free. */
export type EnemyId = keyof typeof ENEMIES;

/** Every enemy id in a fixed order. An enemy's index here is its compact `kind` in the sim pools. */
export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];

/** Definitions in `ENEMY_IDS` order, for index-based lookups in hot loops. */
export const ENEMY_DEFS: readonly EnemyDef[] = ENEMY_IDS.map((id) => ENEMIES[id]);

/** The biggest teammate radius, used to size spatial queries so no overlap is missed. */
export const MAX_ENEMY_RADIUS = Math.max(...ENEMY_DEFS.map((def) => def.radius));
