import type { WeaponBehavior, WeaponDef } from '@/game/content';
import type { PlayerState, WeaponSlot, World } from '../../state/world';
import { orbitBehavior } from './orbit';
import { projectileBehavior } from './projectile';
import { shockwaveBehavior } from './shockwave';
import { zoneBehavior } from './zone';

/** Runs one weapon for one tick. */
export type WeaponBehaviorFn = (
  world: World,
  player: PlayerState,
  slot: WeaponSlot,
  def: WeaponDef,
  dt: number,
) => void;

/**
 * Maps each behavior kind to the code that runs it. A new weapon that reuses a kind is a data edit;
 * a new kind is a new file, an entry here, a test and a render config.
 */
export const WEAPON_BEHAVIORS: Record<WeaponBehavior, WeaponBehaviorFn> = {
  projectile: projectileBehavior,
  orbit: orbitBehavior,
  shockwave: shockwaveBehavior,
  zone: zoneBehavior,
};
