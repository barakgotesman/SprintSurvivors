import { describe, expect, it } from 'vitest';
import { ParticlePool } from './particles';

/**
 * A fixed "random" source so particle tests are repeatable.
 *
 * @returns A number in [0, 1).
 */
function half(): number {
  return 0.5;
}

describe('ParticlePool', () => {
  it('starts empty', () => {
    expect(new ParticlePool(8).activeCount).toBe(0);
  });

  it('counts spawned particles', () => {
    const pool = new ParticlePool(16);
    pool.spawnPuff(0, 0, 1);
    pool.spawnBits(0, 0, 5, half);
    expect(pool.activeCount).toBe(6);
  });

  it('counts rings', () => {
    const pool = new ParticlePool(8);
    pool.spawnRing(0, 0, 4, false);
    pool.spawnRing(1, 1, 2, true);
    expect(pool.activeCount).toBe(2);
    pool.update(1);
    expect(pool.activeCount).toBe(0);
  });

  it('retires particles once their time is up', () => {
    const pool = new ParticlePool(16);
    pool.spawnPuff(0, 0, 1);
    pool.spawnBits(0, 0, 3, half);
    pool.update(0.2);
    expect(pool.activeCount).toBeGreaterThan(0);
    pool.update(1);
    expect(pool.activeCount).toBe(0);
  });

  it('overwrites the oldest particles when full instead of growing', () => {
    const pool = new ParticlePool(4);
    for (let i = 0; i < 10; i++) {
      pool.spawnPuff(i, 0, 1);
    }
    expect(pool.activeCount).toBe(4);
  });
});
