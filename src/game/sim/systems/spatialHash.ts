import type { World } from '../state/world';

/**
 * Re-indexes enemy positions into the spatial hash. It runs twice per tick: once before steering
 * (so separation sees where everyone stands) and once after it (so weapons and damage see where
 * everyone ended up).
 *
 * @param world - The world whose hash to rebuild.
 */
export function spatialHashSystem(world: World): void {
  world.hash.rebuild(world.enemies);
}
