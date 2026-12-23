import type { EnemyDef } from './types';

/**
 * The teammates. Numbers are first-pass guesses tuned against the headless bot in a later phase.
 * Player speed is 7 units/s, so even the fastest teammate can be outrun.
 */
export const ENEMIES = {
  junior: { nameKey: 'junior', hp: 24, speed: 2.6, radius: 0.5, contactDamage: 5, points: 1 },
  pm: { nameKey: 'pm', hp: 24, speed: 3.6, radius: 0.45, contactDamage: 6, points: 1 },
  sales: { nameKey: 'sales', hp: 15, speed: 5.2, radius: 0.35, contactDamage: 5, points: 1 },
  manager: { nameKey: 'manager', hp: 110, speed: 1.6, radius: 0.85, contactDamage: 12, points: 3 },
  designer: { nameKey: 'designer', hp: 48, speed: 2.3, radius: 0.55, contactDamage: 7, points: 2 },
  qa: { nameKey: 'qa', hp: 40, speed: 3.1, radius: 0.5, contactDamage: 8, points: 2 },
  // Stage bosses: one per stage, each bigger than the last. All are slow enough to kite.
  teamLead: {
    nameKey: 'teamLead',
    hp: 650,
    speed: 1.9,
    radius: 1.25,
    contactDamage: 14,
    points: 12,
    boss: true,
  },
  designLead: {
    nameKey: 'designLead',
    hp: 1200,
    speed: 2.1,
    radius: 1.3,
    contactDamage: 16,
    points: 16,
    boss: true,
  },
  qaLead: {
    nameKey: 'qaLead',
    hp: 2000,
    speed: 2.3,
    radius: 1.35,
    contactDamage: 18,
    points: 20,
    boss: true,
  },
  director: {
    nameKey: 'director',
    hp: 3200,
    speed: 2.2,
    radius: 1.5,
    contactDamage: 20,
    points: 26,
    boss: true,
  },
  ceo: {
    nameKey: 'ceo',
    hp: 5200,
    speed: 2.0,
    radius: 1.7,
    contactDamage: 24,
    points: 40,
    boss: true,
  },
} as const satisfies Record<string, EnemyDef>;

/** Id of a teammate type, derived from the data so a new entry gets a type for free. */
export type EnemyId = keyof typeof ENEMIES;

/** Every enemy id in a fixed order. An enemy's index here is its compact `kind` in the sim pools. */
export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];

/** Definitions in `ENEMY_IDS` order, for index-based lookups in hot loops. */
export const ENEMY_DEFS: readonly EnemyDef[] = ENEMY_IDS.map((id) => ENEMIES[id]);

/** The biggest teammate radius, used to size spatial queries so no overlap is missed. */
export const MAX_ENEMY_RADIUS = Math.max(...ENEMY_DEFS.map((def) => def.radius));
