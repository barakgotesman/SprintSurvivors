import { PASSIVES, WEAPONS } from '@/game/content';
import type { PassiveId, WeaponId } from '@/game/content';
import { upgrades } from '@/strings';

/** The text shown for an item. */
export interface ItemText {
  readonly name: string;
  readonly description: string;
}

/**
 * The highest level an item can reach, for the level pips on a card.
 *
 * @param id - A weapon or passive id.
 * @returns The maximum level, or 0 for an unknown id.
 */
export function maxLevelOf(id: string): number {
  if (id in WEAPONS) {
    return WEAPONS[id as WeaponId].levels.length;
  }
  if (id in PASSIVES) {
    return PASSIVES[id as PassiveId].maxLevel;
  }
  return 0;
}

/**
 * The name and one-line description of an item. An id with no text falls back to the id itself, so
 * a missing string is visible instead of blank (`validate-content` catches it before release).
 *
 * @param id - A weapon or passive id.
 * @returns The text to show.
 */
export function itemText(id: string): ItemText {
  const text = (upgrades as Record<string, ItemText | undefined>)[id];
  return text ?? { name: id, description: '' };
}
