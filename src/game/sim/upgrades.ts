import { COMBAT, PASSIVES, PASSIVE_IDS, PLAYER, UPGRADES, WEAPONS } from '@/game/content';
import type { PassiveId, WeaponId } from '@/game/content';
import { BASE_STATS } from './state/world';
import type { PlayerState, PlayerStats, UpgradeChoice } from './state/world';

/**
 * Works out a player's stat multipliers from their passive levels.
 *
 * @param passives - Level of each passive, indexed like `PASSIVE_IDS`.
 * @returns The combined stats.
 */
export function computeStats(passives: readonly number[]): PlayerStats {
  let fireRate = 0;
  let damage = 0;
  let extraProjectiles = 0;
  let damageReduction = 0;
  let speed = 0;
  let pickupRadius = 0;
  let maxHpBonus = 0;
  let shieldCharges = 0;
  PASSIVE_IDS.forEach((id, index) => {
    const def = PASSIVES[id];
    const amount = def.perLevel * (passives[index] ?? 0);
    switch (def.effect) {
      case 'fireRate':
        fireRate += amount;
        break;
      case 'damage':
        damage += amount;
        break;
      case 'projectiles':
        extraProjectiles += amount;
        break;
      case 'damageReduction':
        damageReduction += amount;
        break;
      case 'speed':
        speed += amount;
        break;
      case 'pickupRadius':
        pickupRadius += amount;
        break;
      case 'maxHp':
        maxHpBonus += amount;
        break;
      case 'shield':
        shieldCharges += amount;
        break;
    }
  });
  return {
    ...BASE_STATS,
    fireRate: 1 + fireRate,
    damage: 1 + damage,
    extraProjectiles,
    damageReduction: Math.min(COMBAT.maxDamageReduction, damageReduction),
    speed: 1 + speed,
    pickupRadius: 1 + pickupRadius,
    maxHpBonus,
    shieldCharges,
  };
}

/**
 * Re-derives everything a player's passives change: stats, speed, pickup radius, max HP and the
 * shield. Raising max HP also heals by the same amount, so the bar does not look emptier.
 *
 * @param player - The player to update.
 */
export function recomputeStats(player: PlayerState): void {
  const stats = computeStats(player.passives);
  player.stats = stats;
  player.speed = PLAYER.speed * stats.speed;
  player.pickupRadius = PLAYER.pickupRadius * stats.pickupRadius;
  const maxHp = PLAYER.maxHp + stats.maxHpBonus;
  player.hp += Math.max(0, maxHp - player.maxHp);
  player.maxHp = maxHp;
  if (stats.shieldCharges > player.shieldMax) {
    player.shield += stats.shieldCharges - player.shieldMax;
  }
  player.shieldMax = stats.shieldCharges;
  player.shieldTimer = COMBAT.shieldRecharge;
}

/**
 * The level of a weapon the player owns.
 *
 * @param player - The player.
 * @param id - Weapon id.
 * @returns The level, or 0 when not owned.
 */
export function weaponLevel(player: PlayerState, id: string): number {
  return player.weapons.find((slot) => slot.id === id)?.level ?? 0;
}

/**
 * The level of a passive the player owns.
 *
 * @param player - The player.
 * @param id - Passive id.
 * @returns The level, or 0 when not owned.
 */
export function passiveLevel(player: PlayerState, id: string): number {
  const index = PASSIVE_IDS.indexOf(id as PassiveId);
  return index < 0 ? 0 : (player.passives[index] ?? 0);
}

/**
 * Gives a player the chosen upgrade: a new weapon, a weapon level, or a passive level.
 *
 * @param player - The player.
 * @param choice - The card they picked.
 */
export function applyChoice(player: PlayerState, choice: UpgradeChoice): void {
  if (choice.kind === 'weapon') {
    const slot = player.weapons.find((s) => s.id === choice.id);
    if (slot) {
      slot.level = choice.level;
    } else if (choice.id in WEAPONS) {
      player.weapons.push({
        id: choice.id as WeaponId,
        level: choice.level,
        cooldown: 0,
        phase: 0,
      });
    }
    return;
  }
  const index = PASSIVE_IDS.indexOf(choice.id as PassiveId);
  if (index < 0) {
    return;
  }
  player.passives[index] = choice.level;
  recomputeStats(player);
  if (choice.id === 'espresso') {
    player.hp = Math.min(player.maxHp, player.hp + player.maxHp * UPGRADES.espressoHeal);
  }
}
