/**
 * Weapon and passive names and one-line descriptions, keyed by item id (the keys of `WEAPONS` and
 * `PASSIVES` in `game/content`). `scripts/validate-content.ts` checks every id has an entry.
 */
export const upgrades = {
  laptop: {
    name: 'Laptop',
    description: 'Types lines of code at the nearest teammate.',
  },
  duck: {
    name: 'Rubber Duck',
    description: 'Ducks circle you and debug teammates on touch.',
  },
  forcePush: {
    name: 'Force Push',
    description: 'A shockwave that shoves the whole team back.',
  },
  stackOverflow: {
    name: 'Stack Overflow',
    description: 'Copy-pasted answers rain down on teammates.',
  },
  keyboard: {
    name: 'Mechanical Keyboard',
    description: 'Your weapons fire faster.',
  },
  cleanCode: {
    name: 'Clean Code',
    description: 'Everything you do hits harder.',
  },
  monitor: {
    name: 'Second Monitor',
    description: 'One extra line of code per shot.',
  },
  headphones: {
    name: 'Noise-Cancelling Headphones',
    description: 'You ignore part of every hit.',
  },
  standingDesk: {
    name: 'Standing Desk',
    description: 'You walk faster.',
  },
  slack: {
    name: 'Slack Notifications',
    description: 'Story points fly to you from further away.',
  },
  espresso: {
    name: 'Espresso',
    description: 'Heals you and raises your max HP.',
  },
  unitTests: {
    name: 'Unit Tests',
    description: 'A shield that blocks a hit, then recharges.',
  },
} as const;

/** Id of an item that has text. */
export type UpgradeTextId = keyof typeof upgrades;
