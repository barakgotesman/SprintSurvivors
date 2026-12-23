import type { WeaponDef } from './types';

/**
 * Weapons. The Laptop starts at the numbers from CLAUDE.md section 9: a volley every 0.55 s,
 * 15 damage, projectiles flying 22 units/s. More levels arrive with the progression phase.
 */
export const WEAPONS = {
  laptop: {
    nameKey: 'laptop',
    behavior: 'projectile',
    levels: [
      {
        cooldown: 0.55,
        damage: 15,
        count: 1,
        pierce: 0,
        speed: 22,
        lifetime: 0.9,
        radius: 0.25,
        spread: 0.22,
      },
    ],
  },
} as const satisfies Record<string, WeaponDef>;

/** Id of a weapon, derived from the data. */
export type WeaponId = keyof typeof WEAPONS;

/** Every weapon id in a fixed order. */
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** Weapon every player starts with. */
export const STARTING_WEAPON: WeaponId = 'laptop';
