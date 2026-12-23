/**
 * Limits a value to a range.
 *
 * @param value - The value to limit.
 * @param min - Lower bound.
 * @param max - Upper bound.
 * @returns `value`, or the nearest bound.
 */
export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Squared distance between two points. Cheaper than a distance, enough for comparisons.
 *
 * @param ax - First point x.
 * @param ay - First point y.
 * @param bx - Second point x.
 * @param by - Second point y.
 * @returns The squared distance.
 */
export function distSq(ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  return dx * dx + dy * dy;
}

/**
 * Finds NaN or infinite values in the first `count` slots of an array. Used by tests and the
 * headless runner to catch a corrupted simulation early.
 *
 * @param values - The array to scan.
 * @param count - How many leading elements to check.
 * @returns True if any checked value is not a finite number.
 */
export function hasNonFinite(values: Float32Array, count: number): boolean {
  for (let i = 0; i < count; i++) {
    if (!Number.isFinite(values[i])) {
      return true;
    }
  }
  return false;
}

/**
 * Reads an array slot as a number. Under `noUncheckedIndexedAccess` every typed-array read could
 * be `undefined`; this keeps that one fallback in one place instead of an `?? 0` at every read.
 *
 * @param values - The array to read.
 * @param index - The slot to read.
 * @returns The stored number, or 0 if the index is out of range.
 */
export function at(values: ArrayLike<number>, index: number): number {
  return values[index] ?? 0;
}
