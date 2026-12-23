import { describe, expect, it } from 'vitest';
import { sortByKey } from './sort';

describe('sortByKey', () => {
  it('orders indices by ascending key', () => {
    const keys = new Float32Array([5, 1, 4, 2, 3]);
    const order = Int32Array.from([0, 1, 2, 3, 4]);
    sortByKey(order, 5, keys);
    expect(Array.from(order)).toEqual([1, 3, 4, 2, 0]);
  });

  it('only sorts the requested prefix', () => {
    const keys = new Float32Array([3, 2, 1, 0]);
    const order = Int32Array.from([0, 1, 2, 3]);
    sortByKey(order, 3, keys);
    expect(Array.from(order)).toEqual([2, 1, 0, 3]);
  });

  it('keeps equal keys in their original order', () => {
    const keys = new Float32Array([1, 1, 1, 0]);
    const order = Int32Array.from([0, 1, 2, 3]);
    sortByKey(order, 4, keys);
    expect(Array.from(order)).toEqual([3, 0, 1, 2]);
  });
});
