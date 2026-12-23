import { COMBAT, ENEMY_DEFS, MAX_ENEMY_RADIUS, PLAYER, stageDef } from '@/game/content';
import { at, distSq } from '@/lib';
import type { PlayerState, World } from '../state/world';
import type { StepContext } from './context';

/**
 * Applies projectile hits. A projectile damages each enemy it touches once, and stops when it runs
 * out of pierce. Enemies at or below zero HP are skipped here and removed by the deaths system.
 *
 * @param world - The world to update.
 */
function projectileHits(world: World): void {
  const { projectiles, enemies, hash, queryBuffer } = world;
  for (let p = 0; p < projectiles.highWater; p++) {
    if (projectiles.alive[p] === 0) {
      continue;
    }
    const px = at(projectiles.x, p);
    const py = at(projectiles.y, p);
    const pr = at(projectiles.radius, p);
    const found = hash.query(px, py, pr + MAX_ENEMY_RADIUS, queryBuffer);
    for (let k = 0; k < found; k++) {
      const e = at(queryBuffer, k);
      if (enemies.alive[e] === 0 || at(enemies.hp, e) <= 0 || projectiles.lastHit[p] === e) {
        continue;
      }
      const reach = pr + (ENEMY_DEFS[at(enemies.kind, e)]?.radius ?? 0);
      if (distSq(px, py, at(enemies.x, e), at(enemies.y, e)) > reach * reach) {
        continue;
      }
      enemies.hp[e] = at(enemies.hp, e) - at(projectiles.damage, p);
      projectiles.lastHit[p] = e;
      if (at(projectiles.pierceLeft, p) === 0) {
        projectiles.release(p);
        break;
      }
      projectiles.pierceLeft[p] = at(projectiles.pierceLeft, p) - 1;
    }
  }
}

/**
 * Recharges a player's shield one charge at a time while it is below its maximum.
 *
 * @param player - The player.
 * @param dt - Seconds per tick.
 */
function rechargeShield(player: PlayerState, dt: number): void {
  if (player.shield >= player.shieldMax) {
    player.shieldTimer = COMBAT.shieldRecharge;
    return;
  }
  player.shieldTimer -= dt;
  if (player.shieldTimer <= 0) {
    player.shield++;
    player.shieldTimer = COMBAT.shieldRecharge;
  }
}

/**
 * Applies contact damage from teammates touching a player. A player takes the strongest touching
 * teammate's damage, then gets a short immunity window so a crowd cannot melt them in one tick.
 *
 * @param world - The world to update.
 * @param dt - Seconds per tick.
 */
function contactDamage(world: World, dt: number): void {
  const { enemies, hash, queryBuffer, events } = world;
  const damageMul = stageDef(world.stage).damageMul;
  for (const player of world.players) {
    player.invuln = Math.max(0, player.invuln - dt);
    rechargeShield(player, dt);
    if (!player.alive || player.invuln > 0) {
      continue;
    }
    const found = hash.query(player.x, player.y, PLAYER.radius + MAX_ENEMY_RADIUS, queryBuffer);
    let damage = 0;
    for (let k = 0; k < found; k++) {
      const e = at(queryBuffer, k);
      const def = ENEMY_DEFS[at(enemies.kind, e)];
      if (!def || enemies.alive[e] === 0 || at(enemies.hp, e) <= 0) {
        continue;
      }
      const reach = PLAYER.radius + def.radius;
      if (distSq(player.x, player.y, at(enemies.x, e), at(enemies.y, e)) <= reach * reach) {
        damage = Math.max(damage, def.contactDamage * damageMul);
      }
    }
    if (damage <= 0) {
      continue;
    }
    if (player.shield > 0) {
      // The shield soaks the whole hit, and the usual immunity window still applies.
      player.shield--;
      player.invuln = PLAYER.invulnSeconds;
      continue;
    }
    damage *= 1 - player.stats.damageReduction;
    player.hp = Math.max(0, player.hp - damage);
    player.invuln = PLAYER.invulnSeconds;
    events.push({ type: 'playerHit', player: player.index, damage });
    if (player.hp === 0) {
      player.alive = false;
      events.push({ type: 'playerDown', player: player.index });
    }
  }
}

/**
 * Damage step: projectiles hurt teammates, teammates hurt players.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function damageSystem(world: World, ctx: StepContext): void {
  projectileHits(world);
  contactDamage(world, ctx.dt);
}
