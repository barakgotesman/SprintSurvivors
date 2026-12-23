import type { PhysicsPort } from './ports';

/**
 * Physics that does nothing. The sim moves everything itself, so headless runs, tests, the balance
 * bot and the "physics off" setting all work without Rapier.
 */
export const nullPhysics: PhysicsPort = {
  /**
   * Does nothing.
   */
  step(): void {
    // Intentionally empty: there is no physics world to advance.
  },
  /**
   * Does nothing.
   */
  syncToSim(): void {
    // Intentionally empty: no body transforms to copy back.
  },
};
