import { PASSIVES, PASSIVE_IDS, UPGRADES, WEAPONS, WEAPON_IDS } from '@/game/content';
import type { PassiveDef, WeaponDef } from '@/game/content';
import type { PlayerState, UpgradeChoice, World } from './state/world';
import { passiveLevel, weaponLevel } from './upgrades';

/** An upgrade that could be offered, with how likely it is. */
interface Candidate {
  readonly choice: UpgradeChoice;
  readonly weight: number;
}

/**
 * Weapon cards a player could be offered: levels of weapons they own (until maxed) and new weapons
 * while they have a free slot.
 *
 * @param player - The player choosing.
 * @param coop - True in a two-player run.
 * @returns The weapon candidates with their weights.
 */
function weaponCandidates(player: PlayerState, coop: boolean): Candidate[] {
  const out: Candidate[] = [];
  for (const id of WEAPON_IDS) {
    const def: WeaponDef = WEAPONS[id];
    const level = weaponLevel(player, id);
    if (def.coopOnly && !coop) {
      continue;
    }
    if (level > 0 && level < def.levels.length) {
      out.push({ choice: { kind: 'weapon', id, level: level + 1 }, weight: UPGRADES.ownedWeight });
    } else if (level === 0 && player.weapons.length < UPGRADES.maxWeapons) {
      out.push({ choice: { kind: 'weapon', id, level: 1 }, weight: UPGRADES.newWeight });
    }
  }
  return out;
}

/**
 * Passive cards a player could be offered: levels of passives they own (until maxed) and new ones
 * while they have a free slot.
 *
 * @param player - The player choosing.
 * @param coop - True in a two-player run.
 * @returns The passive candidates with their weights.
 */
function passiveCandidates(player: PlayerState, coop: boolean): Candidate[] {
  const out: Candidate[] = [];
  const owned = player.passives.filter((level) => level > 0).length;
  for (const id of PASSIVE_IDS) {
    const def: PassiveDef = PASSIVES[id];
    const level = passiveLevel(player, id);
    if (def.coopOnly && !coop) {
      continue;
    }
    if (level > 0 && level < def.maxLevel) {
      out.push({ choice: { kind: 'passive', id, level: level + 1 }, weight: UPGRADES.ownedWeight });
    } else if (level === 0 && owned < UPGRADES.maxPassives) {
      out.push({ choice: { kind: 'passive', id, level: 1 }, weight: UPGRADES.newWeight });
    }
  }
  return out;
}

/**
 * Draws the cards for one level-up. Distinct cards, weighted so that levelling something you own is
 * a little more likely than a new item, using the run's seeded RNG so the same run offers the same
 * cards. Fewer than three come back when fewer are available (everything maxed gives none).
 *
 * @param world - The world (supplies the RNG and the player count).
 * @param player - The player choosing.
 * @returns The offered choices.
 */
export function rollChoices(world: World, player: PlayerState): UpgradeChoice[] {
  const coop = world.players.length > 1;
  const pool = [...weaponCandidates(player, coop), ...passiveCandidates(player, coop)];
  const picked: UpgradeChoice[] = [];
  while (picked.length < UPGRADES.choicesPerLevel && pool.length > 0) {
    let total = 0;
    for (const candidate of pool) {
      total += candidate.weight;
    }
    let roll = world.rng.next() * total;
    let index = 0;
    for (; index < pool.length - 1; index++) {
      roll -= pool[index]?.weight ?? 0;
      if (roll < 0) {
        break;
      }
    }
    const [chosen] = pool.splice(index, 1);
    if (chosen) {
      picked.push(chosen.choice);
    }
  }
  return picked;
}
