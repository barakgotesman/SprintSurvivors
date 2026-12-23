import { WEAPONS } from '@/game/content';
import type { WeaponDef } from '@/game/content';
import type { World } from '../../state/world';
import type { StepContext } from '../context';
import { WEAPON_BEHAVIORS } from './registry';

/**
 * Runs every weapon of every living player through the code for its behavior kind.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function weaponsSystem(world: World, ctx: StepContext): void {
  for (const player of world.players) {
    if (!player.alive) {
      continue;
    }
    for (const slot of player.weapons) {
      const def: WeaponDef = WEAPONS[slot.id];
      WEAPON_BEHAVIORS[def.behavior](world, player, slot, def, ctx.dt);
    }
  }
}
