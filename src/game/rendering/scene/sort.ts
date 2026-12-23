/** Keys of the sort in progress. A module-level handle lets the comparator be created only once. */
let activeKeys: Float32Array = new Float32Array(0);

/**
 * Orders two items by their key (ascending).
 *
 * @param a - First item index.
 * @param b - Second item index.
 * @returns Negative when `a` sorts first.
 */
const byKey = (a: number, b: number): number => (activeKeys[a] ?? 0) - (activeKeys[b] ?? 0);

/**
 * Sorts item indices by key, ascending. Used to draw characters from the top of the screen to the
 * bottom, so a figure further down overlaps the one behind it. The sort is stable.
 *
 * @param order - Item indices to sort in place; the first `count` entries are used.
 * @param count - How many entries to sort.
 * @param keys - Sort key of every item, indexed by item.
 */
export function sortByKey(order: Int32Array, count: number, keys: Float32Array): void {
  activeKeys = keys;
  order.subarray(0, count).sort(byKey);
}
