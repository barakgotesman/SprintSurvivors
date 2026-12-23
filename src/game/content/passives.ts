import type { PassiveDef } from './types';

/**
 * Passives: the setup around the computer. Each one is a stat modifier that grows with its level
 * (CLAUDE.md section 2). `perLevel` means a fraction for most effects, a count for extra
 * projectiles and shield charges, and an amount of HP for max HP.
 */
export const PASSIVES = {
  keyboard: { nameKey: 'keyboard', maxLevel: 5, effect: 'fireRate', perLevel: 0.12 },
  cleanCode: { nameKey: 'cleanCode', maxLevel: 5, effect: 'damage', perLevel: 0.15 },
  monitor: { nameKey: 'monitor', maxLevel: 3, effect: 'projectiles', perLevel: 1 },
  headphones: { nameKey: 'headphones', maxLevel: 5, effect: 'damageReduction', perLevel: 0.08 },
  standingDesk: { nameKey: 'standingDesk', maxLevel: 5, effect: 'speed', perLevel: 0.08 },
  slack: { nameKey: 'slack', maxLevel: 5, effect: 'pickupRadius', perLevel: 0.3 },
  espresso: { nameKey: 'espresso', maxLevel: 5, effect: 'maxHp', perLevel: 15 },
  unitTests: { nameKey: 'unitTests', maxLevel: 3, effect: 'shield', perLevel: 1 },
} as const satisfies Record<string, PassiveDef>;

/** Id of a passive, derived from the data. */
export type PassiveId = keyof typeof PASSIVES;

/** Every passive id in a fixed order. A passive's index here is its slot in `PlayerState.passives`. */
export const PASSIVE_IDS = Object.keys(PASSIVES) as PassiveId[];
