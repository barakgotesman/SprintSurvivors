import type { World } from '../state/world';
import type { StepContext } from './context';

/**
 * The one two-way sync point with physics: step the physics world, then copy the authoritative
 * transforms of physics-driven bodies back into the sim. With `nullPhysics` this does nothing.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the physics port and the tick length.
 */
export function physicsSyncSystem(world: World, ctx: StepContext): void {
  ctx.physics.step(ctx.dt);
  ctx.physics.syncToSim(world);
}
