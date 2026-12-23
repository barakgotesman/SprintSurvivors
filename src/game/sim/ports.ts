import type { World } from './state/world';

/**
 * What the sim needs from a physics engine, and nothing more. Rapier implements this in
 * `game/physics`; headless runs and tests use `nullPhysics`. This is the only two-way sync point
 * between the sim and the outside world (CLAUDE.md section 6).
 */
export interface PhysicsPort {
  /**
   * Advances physics by one fixed step. Called once per tick, after intents are applied.
   *
   * @param dt - Seconds per tick.
   */
  step(dt: number): void;

  /**
   * Copies the authoritative transforms of physics-driven bodies back into sim state.
   *
   * @param world - The world to update.
   */
  syncToSim(world: World): void;
}
