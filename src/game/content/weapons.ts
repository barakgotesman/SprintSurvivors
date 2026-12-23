import type { WeaponDef } from './types';

/**
 * Weapons. The Laptop level 1 is the CLAUDE.md section 9 starting weapon: a volley every 0.55 s,
 * 15 damage, projectiles flying 22 units/s. Later levels raise rate, damage, count and pierce.
 * All numbers are first-pass guesses tuned against the headless bot.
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
      {
        cooldown: 0.5,
        damage: 18,
        count: 1,
        pierce: 0,
        speed: 22,
        lifetime: 0.9,
        radius: 0.25,
        spread: 0.22,
      },
      {
        cooldown: 0.45,
        damage: 18,
        count: 2,
        pierce: 0,
        speed: 23,
        lifetime: 0.9,
        radius: 0.25,
        spread: 0.22,
      },
      {
        cooldown: 0.42,
        damage: 22,
        count: 2,
        pierce: 1,
        speed: 24,
        lifetime: 0.9,
        radius: 0.28,
        spread: 0.22,
      },
      {
        cooldown: 0.38,
        damage: 26,
        count: 3,
        pierce: 1,
        speed: 25,
        lifetime: 0.9,
        radius: 0.3,
        spread: 0.2,
      },
    ],
  },
  duck: {
    nameKey: 'duck',
    behavior: 'orbit',
    levels: [
      { count: 1, radius: 2.2, speed: 3.2, damage: 12, bodyRadius: 0.5, knockback: 0.6 },
      { count: 2, radius: 2.3, speed: 3.4, damage: 14, bodyRadius: 0.5, knockback: 0.7 },
      { count: 2, radius: 2.5, speed: 3.8, damage: 18, bodyRadius: 0.55, knockback: 0.8 },
      { count: 3, radius: 2.6, speed: 3.9, damage: 20, bodyRadius: 0.55, knockback: 0.9 },
      { count: 3, radius: 2.9, speed: 4.2, damage: 26, bodyRadius: 0.6, knockback: 1.1 },
    ],
  },
  forcePush: {
    nameKey: 'forcePush',
    behavior: 'shockwave',
    levels: [
      { cooldown: 6, radius: 4, damage: 20, knockback: 3 },
      { cooldown: 5.5, radius: 4.6, damage: 26, knockback: 3.4 },
      { cooldown: 5, radius: 5.2, damage: 32, knockback: 3.8 },
      { cooldown: 4.5, radius: 5.8, damage: 40, knockback: 4.2 },
      { cooldown: 4, radius: 6.5, damage: 50, knockback: 4.8 },
    ],
  },
  stackOverflow: {
    nameKey: 'stackOverflow',
    behavior: 'zone',
    levels: [
      { cooldown: 2.6, strikes: 2, strikeRadius: 1.4, range: 8, damage: 26 },
      { cooldown: 2.4, strikes: 3, strikeRadius: 1.5, range: 8.5, damage: 30 },
      { cooldown: 2.2, strikes: 3, strikeRadius: 1.7, range: 9, damage: 36 },
      { cooldown: 2, strikes: 4, strikeRadius: 1.8, range: 9.5, damage: 42 },
      { cooldown: 1.8, strikes: 5, strikeRadius: 2, range: 10, damage: 50 },
    ],
  },
} as const satisfies Record<string, WeaponDef>;

/** Id of a weapon, derived from the data. */
export type WeaponId = keyof typeof WEAPONS;

/** Every weapon id in a fixed order. */
export const WEAPON_IDS = Object.keys(WEAPONS) as WeaponId[];

/** Weapon every player starts with. */
export const STARTING_WEAPON: WeaponId = 'laptop';
