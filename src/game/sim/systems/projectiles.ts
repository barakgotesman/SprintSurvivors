import { at } from '@/lib';
import type { World } from '../state/world';
import type { StepContext } from './context';

/**
 * Flies every projectile forward and retires the ones whose time is up.
 *
 * @param world - The world to update.
 * @param ctx - Supplies the tick length.
 */
export function projectilesSystem(world: World, ctx: StepContext): void {
  const { projectiles } = world;
  for (let i = 0; i < projectiles.highWater; i++) {
    if (projectiles.alive[i] === 0) {
      continue;
    }
    projectiles.x[i] = at(projectiles.x, i) + at(projectiles.vx, i) * ctx.dt;
    projectiles.y[i] = at(projectiles.y, i) + at(projectiles.vy, i) * ctx.dt;
    projectiles.life[i] = at(projectiles.life, i) - ctx.dt;
    if (at(projectiles.life, i) <= 0) {
      projectiles.release(i);
    }
  }
}
