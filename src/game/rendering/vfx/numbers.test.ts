import { describe, expect, it } from 'vitest';
import { FloatingNumbers, digitAt, digitCount } from './numbers';

describe('digits', () => {
  it('counts digits', () => {
    expect(digitCount(0)).toBe(1);
    expect(digitCount(9)).toBe(1);
    expect(digitCount(10)).toBe(2);
    expect(digitCount(305)).toBe(3);
    expect(digitCount(12345)).toBe(5);
  });

  it('reads digits from the left', () => {
    expect(digitAt(305, 3, 0)).toBe(3);
    expect(digitAt(305, 3, 1)).toBe(0);
    expect(digitAt(305, 3, 2)).toBe(5);
    expect(digitAt(7, 1, 0)).toBe(7);
  });
});

describe('FloatingNumbers', () => {
  it('shows numbers and retires them', () => {
    const pool = new FloatingNumbers(8);
    pool.spawn(0, 0, 15, false);
    pool.spawn(1, 1, 40, true);
    expect(pool.activeCount).toBe(2);
    pool.update(0.3);
    expect(pool.activeCount).toBe(2);
    pool.update(1);
    expect(pool.activeCount).toBe(0);
  });

  it('does not show zero or tiny damage', () => {
    const pool = new FloatingNumbers(4);
    pool.spawn(0, 0, 0, false);
    pool.spawn(0, 0, 0.2, false);
    expect(pool.activeCount).toBe(0);
  });

  it('overwrites the oldest when full instead of growing', () => {
    const pool = new FloatingNumbers(3);
    for (let i = 1; i <= 9; i++) {
      pool.spawn(0, 0, i, false);
    }
    expect(pool.activeCount).toBe(3);
  });
});
