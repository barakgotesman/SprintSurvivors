/** Adds to the state on every draw; an odd constant keeps the sequence full-period. */
const MULBERRY_INCREMENT = 0x6d2b79f5;
/** 2^32, to map a 32-bit unsigned integer into [0, 1). */
const UINT32_RANGE = 4294967296;

/**
 * Seeded pseudo-random generator (mulberry32). The sim must never call `Math.random`, so the same
 * seed plus the same commands always reproduces the same run.
 */
export class Rng {
  private current: number;

  /**
   * Creates a generator.
   *
   * @param seed - Any integer; it is coerced to an unsigned 32-bit value.
   */
  public constructor(seed: number) {
    this.current = seed >>> 0;
  }

  /**
   * The internal state, so a run can be hashed or resumed exactly.
   *
   * @returns The current unsigned 32-bit state.
   */
  public get state(): number {
    return this.current;
  }

  /**
   * Draws the next float.
   *
   * @returns A number in [0, 1).
   */
  public next(): number {
    this.current = (this.current + MULBERRY_INCREMENT) >>> 0;
    let t = this.current;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / UINT32_RANGE;
  }

  /**
   * Draws an integer.
   *
   * @param maxExclusive - Upper bound, exclusive; must be a positive integer.
   * @returns An integer in [0, maxExclusive).
   */
  public int(maxExclusive: number): number {
    return Math.floor(this.next() * maxExclusive);
  }

  /**
   * Draws a float inside a range.
   *
   * @param min - Lower bound, inclusive.
   * @param max - Upper bound, exclusive.
   * @returns A number in [min, max).
   */
  public range(min: number, max: number): number {
    return min + this.next() * (max - min);
  }
}
