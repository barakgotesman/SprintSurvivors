import { describe, expect, it } from 'vitest';
import { EnemyPool } from './pools';
import { SpatialHash } from './spatialHash';

/**
 * Builds a pool with enemies at the given positions and a hash indexing them.
 *
 * @param positions - Enemy positions as [x, y] pairs.
 * @returns The pool and its hash.
 */
function setup(positions: readonly (readonly [number, number])[]): {
  pool: EnemyPool;
  hash: SpatialHash;
} {
  const pool = new EnemyPool(64);
  for (const [x, y] of positions) {
    const slot = pool.alloc();
    pool.x[slot] = x;
    pool.y[slot] = y;
  }
  const hash = new SpatialHash(64, 2, 256);
  hash.rebuild(pool);
  return { pool, hash };
}

/**
 * Runs a query and returns the found slots sorted, so assertions ignore order.
 *
 * @param hash - The hash to query.
 * @param x - Centre x.
 * @param y - Centre y.
 * @param radius - Radius.
 * @returns Sorted slots.
 */
function found(hash: SpatialHash, x: number, y: number, radius: number): number[] {
  const out = new Int32Array(64);
  const n = hash.query(x, y, radius, out);
  return Array.from(out.slice(0, n)).sort((a, b) => a - b);
}

describe('SpatialHash', () => {
  it('finds nearby enemies and skips far ones', () => {
    const { hash } = setup([
      [0, 0],
      [1, 1],
      [50, 50],
    ]);
    const near = found(hash, 0, 0, 3);
    expect(near).toContain(0);
    expect(near).toContain(1);
    expect(near).not.toContain(2);
  });

  it('handles negative coordinates', () => {
    const { hash } = setup([
      [-5, -5],
      [-5.5, -4.5],
    ]);
    expect(found(hash, -5, -5, 2)).toEqual([0, 1]);
  });

  it('never returns the same enemy twice, even when cells share a bucket', () => {
    // Four buckets force many different cells to collide.
    const pool = new EnemyPool(64);
    for (let i = 0; i < 20; i++) {
      const slot = pool.alloc();
      pool.x[slot] = i * 2.1;
      pool.y[slot] = i * -1.7;
    }
    const hash = new SpatialHash(64, 2, 4);
    hash.rebuild(pool);
    const result = found(hash, 10, -8, 40);
    expect(new Set(result).size).toBe(result.length);
    expect(result).toHaveLength(20);
  });

  it('follows enemies after they move and the hash is rebuilt', () => {
    const { pool, hash } = setup([[0, 0]]);
    pool.x[0] = 30;
    pool.y[0] = 30;
    expect(found(hash, 30, 30, 1)).toEqual([]);
    hash.rebuild(pool);
    expect(found(hash, 30, 30, 1)).toEqual([0]);
    expect(found(hash, 0, 0, 1)).toEqual([]);
  });

  it('ignores released enemies', () => {
    const { pool, hash } = setup([
      [0, 0],
      [0.5, 0.5],
    ]);
    pool.release(0);
    hash.rebuild(pool);
    expect(found(hash, 0, 0, 2)).toEqual([1]);
  });

  it('lists results in ascending slot order within a bucket', () => {
    const { hash } = setup([
      [0.1, 0.1],
      [0.2, 0.2],
      [0.3, 0.3],
    ]);
    const out = new Int32Array(8);
    const n = hash.query(0, 0, 1, out);
    expect(Array.from(out.slice(0, n))).toEqual([0, 1, 2]);
  });

  it('stops writing when the output buffer is full', () => {
    const { hash } = setup([
      [0, 0],
      [0.1, 0],
      [0.2, 0],
    ]);
    expect(hash.query(0, 0, 1, new Int32Array(2))).toBe(2);
  });
});
