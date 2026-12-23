import { describe, expect, it } from 'vitest';
import { HASH_START, hashFloat, hashFloats, hashWord } from './hash';

describe('hash', () => {
  it('is deterministic', () => {
    expect(hashWord(HASH_START, 123)).toBe(hashWord(HASH_START, 123));
    expect(hashFloat(HASH_START, 1.5)).toBe(hashFloat(HASH_START, 1.5));
  });

  it('changes when the input changes by one bit of a float', () => {
    expect(hashFloat(HASH_START, 1)).not.toBe(hashFloat(HASH_START, 1.0000001));
  });

  it('depends on order', () => {
    const ab = hashWord(hashWord(HASH_START, 1), 2);
    const ba = hashWord(hashWord(HASH_START, 2), 1);
    expect(ab).not.toBe(ba);
  });

  it('hashes only the requested prefix of an array', () => {
    const a = new Float32Array([1, 2, 3, 99]);
    const b = new Float32Array([1, 2, 3, 7]);
    expect(hashFloats(HASH_START, a, 3)).toBe(hashFloats(HASH_START, b, 3));
    expect(hashFloats(HASH_START, a, 4)).not.toBe(hashFloats(HASH_START, b, 4));
  });

  it('always returns an unsigned 32-bit integer', () => {
    const h = hashFloat(HASH_START, -0.25);
    expect(Number.isInteger(h)).toBe(true);
    expect(h).toBeGreaterThanOrEqual(0);
    expect(h).toBeLessThanOrEqual(0xffffffff);
  });
});
