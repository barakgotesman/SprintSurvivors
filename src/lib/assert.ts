/**
 * Narrows a value by failing loudly when an invariant is broken.
 *
 * @param condition - The invariant that must hold.
 * @param message - What went wrong, written for the developer who reads the stack trace.
 * @throws {Error} When `condition` is falsy.
 */
export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}
