import { describe, expect, it } from 'vitest';
import { SlotAllocator } from './slots';

describe('SlotAllocator', () => {
  it('hands out slots in ascending order', () => {
    const pool = new SlotAllocator(4);
    expect([pool.alloc(), pool.alloc(), pool.alloc()]).toEqual([0, 1, 2]);
    expect(pool.count).toBe(3);
    expect(pool.highWater).toBe(3);
  });

  it('reuses released slots, last released first', () => {
    const pool = new SlotAllocator(4);
    pool.alloc();
    pool.alloc();
    pool.alloc();
    pool.release(0);
    pool.release(2);
    expect(pool.alloc()).toBe(2);
    expect(pool.alloc()).toBe(0);
    expect(pool.highWater).toBe(3);
  });

  it('returns -1 when full', () => {
    const pool = new SlotAllocator(2);
    pool.alloc();
    pool.alloc();
    expect(pool.alloc()).toBe(-1);
    expect(pool.count).toBe(2);
  });

  it('marks slots alive and dead', () => {
    const pool = new SlotAllocator(2);
    const slot = pool.alloc();
    expect(pool.alive[slot]).toBe(1);
    pool.release(slot);
    expect(pool.alive[slot]).toBe(0);
    expect(pool.count).toBe(0);
  });

  it('ignores releasing a slot that is already free', () => {
    const pool = new SlotAllocator(2);
    const slot = pool.alloc();
    pool.release(slot);
    pool.release(slot);
    expect(pool.count).toBe(0);
    expect(pool.alloc()).toBe(slot);
    expect(pool.alloc()).toBe(1);
  });
});
